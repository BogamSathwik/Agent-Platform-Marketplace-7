import React, { useState, useEffect } from 'react';
import { Star, MessageSquare, Send, ThumbsUp, AlertTriangle, Lightbulb, CheckCircle2, User, ShieldCheck, Lock, RefreshCw, Sparkles } from 'lucide-react';
import API_BASE_URL from '../config/api';

const AgentFeedbackSection = ({ agent, currentUserRole = 'CLIENT', currentUserId = null }) => {
    if (!agent) return null;

    const agentId = agent.AIA_AGENT_ID || agent.id || agent.ID;
    const agentName = agent.AIA_AGENT_NAME || agent.name || 'AI Agent';

    // 3 Distinct Separate Options: 'COMMENTS' | 'FEEDBACK' | 'RATINGS'
    const [activeSection, setActiveSection] = useState('COMMENTS');

    // Role state with optional testing simulator
    const [simulatedRole, setSimulatedRole] = useState(null);
    const effectiveRole = (simulatedRole || currentUserRole || 'CLIENT').toUpperCase();
    const isClient = effectiveRole === 'CLIENT';
    const effectiveClientId = currentUserId || (isClient ? 'CLI-1001' : null);

    // Engagement Data: { comments: [], feedbacks: [], ratings: [], averageRating: 5.0, totalRatings: 0 }
    const [engagement, setEngagement] = useState({
        comments: [],
        feedbacks: [],
        ratings: [],
        averageRating: 5.0,
        totalRatings: 0
    });
    const [loading, setLoading] = useState(false);

    // 1. Comment typing state (anyone can submit)
    const [commentText, setCommentText] = useState('');
    const [commentAuthor, setCommentAuthor] = useState(() => {
        return localStorage.getItem('agentvise_user_name') || (effectiveRole === 'ADMIN' ? 'Platform Admin' : `${effectiveRole} User`);
    });
    const [sendingComment, setSendingComment] = useState(false);
    const [commentError, setCommentError] = useState('');

    // 2. Client Feedback typing state (clients only)
    const [fbImprovements, setFbImprovements] = useState('');
    const [fbProblems, setFbProblems] = useState('');
    const [fbOverall, setFbOverall] = useState('');
    const [sendingFeedback, setSendingFeedback] = useState(false);
    const [feedbackError, setFeedbackError] = useState('');
    const [feedbackSuccess, setFeedbackSuccess] = useState('');

    // 3. Client Rating state (clients only - 5 star max)
    const [selectedStar, setSelectedStar] = useState(5);
    const [hoverStar, setHoverStar] = useState(0);
    const [ratingNote, setRatingNote] = useState('');
    const [submittingRating, setSubmittingRating] = useState(false);
    const [ratingError, setRatingError] = useState('');
    const [ratingSuccess, setRatingSuccess] = useState('');

    // Fetch live engagement data
    const fetchEngagement = async () => {
        if (!agentId) return;
        setLoading(true);
        try {
            const res = await fetch(`${API_BASE_URL}/api/agents/${agentId}/engagement`);
            if (res.ok) {
                const data = await res.json();
                setEngagement(data);

                // If current client has rated, pre-select their rating
                if (effectiveClientId && Array.isArray(data.ratings)) {
                    const myRating = data.ratings.find(r => r.clientId === effectiveClientId);
                    if (myRating) {
                        setSelectedStar(myRating.rating);
                        setRatingNote(myRating.reviewNote || '');
                    }
                }
            }
        } catch (err) {
            console.error('Error fetching engagement data:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEngagement();
    }, [agentId, effectiveClientId]);

    // Handle Comment Submit (open to all)
    const handleSendComment = async (e) => {
        if (e) e.preventDefault();
        if (!commentText.trim()) return;

        setSendingComment(true);
        setCommentError('');
        try {
            const res = await fetch(`${API_BASE_URL}/api/agents/${agentId}/comments`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    text: commentText.trim(),
                    authorName: commentAuthor.trim() || 'Platform User',
                    authorRole: effectiveRole
                })
            });
            if (res.ok) {
                const updated = await res.json();
                setEngagement(updated);
                setCommentText('');
            } else {
                const errData = await res.json().catch(() => ({}));
                setCommentError(errData.error || 'Failed to post comment');
            }
        } catch (err) {
            setCommentError('Network error while posting comment.');
        } finally {
            setSendingComment(false);
        }
    };

    // Handle Feedback Submit (Clients only)
    const handleSendFeedback = async (e) => {
        if (e) e.preventDefault();
        if (!isClient) {
            setFeedbackError('Security restriction: Only verified Clients can submit agent feedback.');
            return;
        }
        if (!fbImprovements.trim() && !fbProblems.trim() && !fbOverall.trim()) {
            setFeedbackError('Please enter improvements, problems faced, or overall feedback.');
            return;
        }

        setSendingFeedback(true);
        setFeedbackError('');
        setFeedbackSuccess('');
        try {
            const token = localStorage.getItem('token');
            const authHeaders = token ? { 'Authorization': `Bearer ${token}` } : {};

            const res = await fetch(`${API_BASE_URL}/api/agents/${agentId}/feedback`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...authHeaders },
                body: JSON.stringify({
                    improvements: fbImprovements.trim(),
                    problems: fbProblems.trim(),
                    overallExperience: fbOverall.trim(),
                    authorName: commentAuthor.trim() || 'Verified Client',
                    authorRole: 'CLIENT',
                    clientId: effectiveClientId || 'CLI-1001'
                })
            });

            if (res.ok) {
                const updated = await res.json();
                setEngagement(updated);
                setFeedbackSuccess('Feedback submitted successfully!');
                setFbImprovements('');
                setFbProblems('');
                setFbOverall('');
                setTimeout(() => setFeedbackSuccess(''), 2500);
            } else {
                const errData = await res.json().catch(() => ({}));
                setFeedbackError(errData.error || 'Failed to save feedback.');
            }
        } catch (err) {
            setFeedbackError('Network error while submitting feedback.');
        } finally {
            setSendingFeedback(false);
        }
    };

    // Handle Rating Submit (Clients only - 5 star max)
    const handleSendRating = async () => {
        if (!isClient) {
            setRatingError('Security restriction: Only registered Clients can submit star ratings.');
            return;
        }

        setSubmittingRating(true);
        setRatingError('');
        setRatingSuccess('');
        try {
            const token = localStorage.getItem('token');
            const authHeaders = token ? { 'Authorization': `Bearer ${token}` } : {};

            const res = await fetch(`${API_BASE_URL}/api/agents/${agentId}/ratings`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...authHeaders },
                body: JSON.stringify({
                    rating: selectedStar,
                    reviewNote: ratingNote.trim(),
                    authorName: commentAuthor.trim() || 'Verified Client',
                    authorRole: 'CLIENT',
                    clientId: effectiveClientId || 'CLI-1001'
                })
            });

            if (res.ok) {
                const updated = await res.json();
                setEngagement(updated);
                setRatingSuccess(`Successfully saved your ${selectedStar}-star rating!`);
                setTimeout(() => setRatingSuccess(''), 2500);
            } else {
                const errData = await res.json().catch(() => ({}));
                setRatingError(errData.error || 'Failed to record rating.');
            }
        } catch (err) {
            setRatingError('Network error while saving rating.');
        } finally {
            setSubmittingRating(false);
        }
    };

    const ratingDescriptions = {
        1: '1 Star - Poor (Significant problems or blockers)',
        2: '2 Stars - Fair (Needs major improvements)',
        3: '3 Stars - Good (Meets expectations)',
        4: '4 Stars - Very Good (High efficiency & reliable)',
        5: '5 Stars - Outstanding (Flawless autonomous performance)'
    };

    // Rating distribution
    const ratingCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    (engagement.ratings || []).forEach(r => {
        const val = Math.round(Number(r.rating)) || 5;
        if (ratingCounts[val] !== undefined) ratingCounts[val]++;
    });

    return (
        <div style={{
            marginTop: '22px',
            paddingTop: '20px',
            borderTop: '1px solid rgba(255, 255, 255, 0.1)',
            width: '100%'
        }}>
            {/* Top Navigation: 3 Distinct Separate Options */}
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
                marginBottom: '16px'
            }}>
                <div style={{
                    display: 'flex',
                    gap: '6px',
                    background: 'rgba(15, 23, 42, 0.85)',
                    padding: '5px',
                    borderRadius: '12px',
                    border: '1px solid rgba(255, 255, 255, 0.12)'
                }}>
                    {/* Option 1: Comments */}
                    <button
                        type="button"
                        onClick={() => setActiveSection('COMMENTS')}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '9px 18px',
                            borderRadius: '9px',
                            fontSize: '13px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            background: activeSection === 'COMMENTS' ? 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)' : 'transparent',
                            color: activeSection === 'COMMENTS' ? '#ffffff' : '#94a3b8',
                            border: 'none',
                            boxShadow: activeSection === 'COMMENTS' ? '0 4px 14px rgba(37, 99, 235, 0.35)' : 'none',
                            transition: 'all 0.15s ease'
                        }}
                    >
                        <MessageSquare size={16} />
                        Comments
                        <span style={{
                            fontSize: '11px',
                            padding: '1px 6px',
                            borderRadius: '10px',
                            background: activeSection === 'COMMENTS' ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.1)',
                            color: '#fff'
                        }}>
                            {(engagement.comments || []).length}
                        </span>
                    </button>

                    {/* Option 2: Feedback */}
                    <button
                        type="button"
                        onClick={() => setActiveSection('FEEDBACK')}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '9px 18px',
                            borderRadius: '9px',
                            fontSize: '13px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            background: activeSection === 'FEEDBACK' ? 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)' : 'transparent',
                            color: activeSection === 'FEEDBACK' ? '#ffffff' : '#94a3b8',
                            border: 'none',
                            boxShadow: activeSection === 'FEEDBACK' ? '0 4px 14px rgba(139, 92, 246, 0.35)' : 'none',
                            transition: 'all 0.15s ease'
                        }}
                    >
                        <ShieldCheck size={16} />
                        Feedback
                        <span style={{
                            fontSize: '11px',
                            padding: '1px 6px',
                            borderRadius: '10px',
                            background: activeSection === 'FEEDBACK' ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.1)',
                            color: '#fff'
                        }}>
                            {(engagement.feedbacks || []).length}
                        </span>
                    </button>

                    {/* Option 3: Ratings (5 Star Max) */}
                    <button
                        type="button"
                        onClick={() => setActiveSection('RATINGS')}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '9px 18px',
                            borderRadius: '9px',
                            fontSize: '13px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            background: activeSection === 'RATINGS' ? 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' : 'transparent',
                            color: activeSection === 'RATINGS' ? '#ffffff' : '#94a3b8',
                            border: 'none',
                            boxShadow: activeSection === 'RATINGS' ? '0 4px 14px rgba(245, 158, 11, 0.35)' : 'none',
                            transition: 'all 0.15s ease'
                        }}
                    >
                        <Star size={16} fill={activeSection === 'RATINGS' ? '#fff' : '#f59e0b'} color="#f59e0b" />
                        Ratings (5 Star Max)
                        <span style={{
                            fontSize: '11px',
                            padding: '1px 6px',
                            borderRadius: '10px',
                            background: activeSection === 'RATINGS' ? 'rgba(255,255,255,0.25)' : 'rgba(245, 158, 11, 0.2)',
                            color: activeSection === 'RATINGS' ? '#fff' : '#fbbf24',
                            fontWeight: '700'
                        }}>
                            {engagement.averageRating} ★
                        </span>
                    </button>
                </div>

                {/* Role Status Tag & Quick Simulator */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{
                        fontSize: '12px',
                        padding: '5px 12px',
                        borderRadius: '20px',
                        background: isClient ? 'rgba(16, 185, 129, 0.15)' : 'rgba(59, 130, 246, 0.15)',
                        border: `1px solid ${isClient ? 'rgba(16, 185, 129, 0.35)' : 'rgba(59, 130, 246, 0.35)'}`,
                        color: isClient ? '#34d399' : '#93c5fd',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                    }}>
                        <User size={13} />
                        <span>Role: <strong>{effectiveRole}</strong> {isClient && effectiveClientId ? `(${effectiveClientId})` : ''}</span>
                    </div>

                    {/* Quick Role Switcher for seamless testing */}
                    <button
                        type="button"
                        onClick={() => setSimulatedRole(isClient ? 'ADMIN' : 'CLIENT')}
                        style={{
                            fontSize: '11px',
                            background: 'rgba(255, 255, 255, 0.06)',
                            border: '1px solid rgba(255, 255, 255, 0.15)',
                            color: '#cbd5e1',
                            padding: '5px 10px',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease'
                        }}
                        title="Click to toggle between Client and Admin role for testing security restrictions"
                    >
                        {isClient ? 'Switch to Admin View' : 'Test as Client'}
                    </button>
                </div>
            </div>

            {/* Window Content */}
            <div style={{
                background: 'rgba(10, 15, 28, 0.85)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '14px',
                padding: '20px',
                boxShadow: '0 10px 30px rgba(0, 0, 0, 0.45)'
            }}>

                {/* ========================================================================= */}
                {/* 1. COMMENTS TAB (Open to ANYONE: Users, Experts, Clients, Admin)           */}
                {/* ========================================================================= */}
                {activeSection === 'COMMENTS' && (
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                            <div>
                                <h4 style={{ margin: 0, fontSize: '15px', color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <MessageSquare size={17} color="#60a5fa" /> Public Discussion & Comments
                                </h4>
                                <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                                    Open to all users, experts, clients, and platform admins.
                                </span>
                            </div>
                            <span style={{ fontSize: '11px', color: '#10b981', background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '3px 8px', borderRadius: '6px' }}>
                                ✓ Open Access
                            </span>
                        </div>

                        {/* Comments Stream */}
                        <div style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '12px',
                            maxHeight: '340px',
                            overflowY: 'auto',
                            paddingRight: '6px',
                            marginBottom: '16px'
                        }}>
                            {(engagement.comments || []).length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '24px', color: '#64748b', fontSize: '13px' }}>
                                    No comments yet. Be the first to start the discussion!
                                </div>
                            ) : (
                                (engagement.comments || []).map((cmt, idx) => (
                                    <div
                                        key={cmt.id || idx}
                                        style={{
                                            background: 'rgba(255, 255, 255, 0.03)',
                                            border: '1px solid rgba(255, 255, 255, 0.08)',
                                            borderRadius: '10px',
                                            padding: '12px 14px'
                                        }}
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <div style={{
                                                    width: '26px',
                                                    height: '26px',
                                                    borderRadius: '50%',
                                                    background: cmt.authorRole === 'Admin' ? 'rgba(168, 85, 247, 0.2)' : cmt.authorRole === 'Expert' ? 'rgba(245, 158, 11, 0.2)' : cmt.authorRole === 'Client' ? 'rgba(59, 130, 246, 0.2)' : 'rgba(16, 185, 129, 0.2)',
                                                    border: '1px solid rgba(255, 255, 255, 0.15)',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    fontSize: '11px',
                                                    fontWeight: '700',
                                                    color: '#fff'
                                                }}>
                                                    {cmt.authorName ? cmt.authorName.charAt(0).toUpperCase() : 'U'}
                                                </div>
                                                <span style={{ fontSize: '13px', fontWeight: '600', color: '#f1f5f9' }}>
                                                    {cmt.authorName}
                                                </span>
                                                <span style={{
                                                    fontSize: '10px',
                                                    padding: '1px 6px',
                                                    borderRadius: '6px',
                                                    fontWeight: '600',
                                                    background: cmt.authorRole === 'Admin' ? 'rgba(168, 85, 247, 0.2)' : cmt.authorRole === 'Expert' ? 'rgba(245, 158, 11, 0.2)' : cmt.authorRole === 'Client' ? 'rgba(59, 130, 246, 0.2)' : 'rgba(16, 185, 129, 0.2)',
                                                    color: cmt.authorRole === 'Admin' ? '#d8b4fe' : cmt.authorRole === 'Expert' ? '#fcd34d' : cmt.authorRole === 'Client' ? '#93c5fd' : '#6ee7b7'
                                                }}>
                                                    {cmt.authorRole || 'User'}
                                                </span>
                                            </div>
                                            <span style={{ fontSize: '11px', color: '#64748b' }}>
                                                {cmt.createdAt ? new Date(cmt.createdAt).toLocaleDateString() : 'Just now'}
                                            </span>
                                        </div>
                                        <div style={{ fontSize: '13px', color: '#cbd5e1', lineHeight: '1.45' }}>
                                            {cmt.text}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        {/* Inline Typing Message Tab & Send for Comments */}
                        <form onSubmit={handleSendComment} style={{
                            background: 'rgba(0, 0, 0, 0.4)',
                            border: '1px solid rgba(255, 255, 255, 0.12)',
                            borderRadius: '12px',
                            padding: '10px 14px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px'
                        }}>
                            <input
                                type="text"
                                value={commentText}
                                onChange={e => setCommentText(e.target.value)}
                                placeholder={`Write a comment or ask about ${agentName}...`}
                                style={{
                                    flex: 1,
                                    background: 'transparent',
                                    border: 'none',
                                    outline: 'none',
                                    color: '#ffffff',
                                    fontSize: '13px'
                                }}
                            />
                            <button
                                type="submit"
                                disabled={sendingComment || !commentText.trim()}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    background: commentText.trim() ? '#3b82f6' : 'rgba(255, 255, 255, 0.1)',
                                    border: 'none',
                                    color: commentText.trim() ? '#fff' : '#64748b',
                                    padding: '8px 16px',
                                    borderRadius: '8px',
                                    fontSize: '13px',
                                    fontWeight: '600',
                                    cursor: commentText.trim() ? 'pointer' : 'default',
                                    transition: 'all 0.15s ease'
                                }}
                            >
                                <Send size={14} />
                                {sendingComment ? 'Sending...' : 'Send'}
                            </button>
                        </form>
                        {commentError && (
                            <div style={{ fontSize: '12px', color: '#f87171', marginTop: '6px' }}>{commentError}</div>
                        )}
                    </div>
                )}

                {/* ========================================================================= */}
                {/* 2. FEEDBACK TAB (Restricted to CLIENTS ONLY)                               */}
                {/* ========================================================================= */}
                {activeSection === 'FEEDBACK' && (
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                            <div>
                                <h4 style={{ margin: 0, fontSize: '15px', color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <ShieldCheck size={17} color="#a78bfa" /> Client Operational Feedback
                                </h4>
                                <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                                    Structured improvements and problems faced submitted by verified business clients.
                                </span>
                            </div>
                            <span style={{
                                fontSize: '11px',
                                color: isClient ? '#34d399' : '#f87171',
                                background: isClient ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                                border: `1px solid ${isClient ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
                                padding: '3px 8px',
                                borderRadius: '6px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                            }}>
                                {isClient ? <CheckCircle2 size={12} /> : <Lock size={12} />}
                                {isClient ? 'Client Submission Active' : 'Client Only (Protected)'}
                            </span>
                        </div>

                        {/* List of Verified Client Feedback Cards */}
                        <div style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '12px',
                            maxHeight: '280px',
                            overflowY: 'auto',
                            paddingRight: '6px',
                            marginBottom: '16px'
                        }}>
                            {(engagement.feedbacks || []).length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '24px', color: '#64748b', fontSize: '13px' }}>
                                    No client feedback submitted yet.
                                </div>
                            ) : (
                                (engagement.feedbacks || []).map((fb, idx) => (
                                    <div
                                        key={fb.id || idx}
                                        style={{
                                            background: 'rgba(255, 255, 255, 0.03)',
                                            border: '1px solid rgba(255, 255, 255, 0.08)',
                                            borderRadius: '10px',
                                            padding: '14px'
                                        }}
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <div style={{
                                                    width: '26px',
                                                    height: '26px',
                                                    borderRadius: '50%',
                                                    background: 'rgba(139, 92, 246, 0.2)',
                                                    border: '1px solid rgba(139, 92, 246, 0.4)',
                                                    color: '#c4b5fd',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    fontSize: '11px',
                                                    fontWeight: '700'
                                                }}>
                                                    {fb.authorName ? fb.authorName.charAt(0).toUpperCase() : 'C'}
                                                </div>
                                                <span style={{ fontSize: '13px', fontWeight: '600', color: '#f8fafc' }}>
                                                    {fb.authorName}
                                                </span>
                                                <span style={{ fontSize: '10px', background: 'rgba(59, 130, 246, 0.2)', color: '#93c5fd', padding: '1px 6px', borderRadius: '6px', fontWeight: '600' }}>
                                                    Client • {fb.clientId || 'CLI'}
                                                </span>
                                            </div>
                                            <span style={{ fontSize: '11px', color: '#64748b' }}>
                                                {fb.createdAt ? new Date(fb.createdAt).toLocaleDateString() : 'Verified Client'}
                                            </span>
                                        </div>

                                        {/* What Improvements can we do */}
                                        {fb.improvements && (
                                            <div style={{ marginBottom: '8px', background: 'rgba(59, 130, 246, 0.08)', border: '1px solid rgba(59, 130, 246, 0.2)', borderRadius: '8px', padding: '8px 12px' }}>
                                                <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#93c5fd', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '2px' }}>
                                                    <Lightbulb size={12} color="#60a5fa" /> What improvements can we do:
                                                </div>
                                                <div style={{ fontSize: '12px', color: '#e2e8f0', lineHeight: '1.4' }}>
                                                    {fb.improvements}
                                                </div>
                                            </div>
                                        )}

                                        {/* What problems are we facing */}
                                        {fb.problems && (
                                            <div style={{ marginBottom: '8px', background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: '8px', padding: '8px 12px' }}>
                                                <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#fca5a5', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '2px' }}>
                                                    <AlertTriangle size={12} color="#f87171" /> Problems & challenges faced:
                                                </div>
                                                <div style={{ fontSize: '12px', color: '#e2e8f0', lineHeight: '1.4' }}>
                                                    {fb.problems}
                                                </div>
                                            </div>
                                        )}

                                        {/* Overall feedback note */}
                                        {fb.overallExperience && (
                                            <div style={{ fontSize: '12px', color: '#cbd5e1', lineHeight: '1.4', marginTop: '6px' }}>
                                                <strong>General evaluation:</strong> {fb.overallExperience}
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>

                        {/* Inline Message Typing Tab for Client Feedback */}
                        {isClient ? (
                            <form onSubmit={handleSendFeedback} style={{
                                background: 'rgba(0, 0, 0, 0.45)',
                                border: '1px solid rgba(139, 92, 246, 0.35)',
                                borderRadius: '12px',
                                padding: '16px'
                            }}>
                                <div style={{ fontSize: '12px', fontWeight: '700', color: '#c4b5fd', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <Sparkles size={14} /> Submit Verified Client Feedback for {agentName}
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                                    <div>
                                        <label style={{ display: 'block', fontSize: '11px', color: '#93c5fd', fontWeight: '600', marginBottom: '4px' }}>
                                            💡 What improvements can we do?
                                        </label>
                                        <input
                                            type="text"
                                            value={fbImprovements}
                                            onChange={e => setFbImprovements(e.target.value)}
                                            placeholder="Suggested features, integration tweaks..."
                                            style={{
                                                width: '100%',
                                                padding: '9px 12px',
                                                borderRadius: '8px',
                                                background: 'rgba(255, 255, 255, 0.05)',
                                                border: '1px solid rgba(255, 255, 255, 0.12)',
                                                color: '#fff',
                                                fontSize: '12px',
                                                boxSizing: 'border-box'
                                            }}
                                        />
                                    </div>

                                    <div>
                                        <label style={{ display: 'block', fontSize: '11px', color: '#fca5a5', fontWeight: '600', marginBottom: '4px' }}>
                                            ⚠️ What are the problems or bad points?
                                        </label>
                                        <input
                                            type="text"
                                            value={fbProblems}
                                            onChange={e => setFbProblems(e.target.value)}
                                            placeholder="Bottlenecks, bugs, or difficulties faced..."
                                            style={{
                                                width: '100%',
                                                padding: '9px 12px',
                                                borderRadius: '8px',
                                                background: 'rgba(255, 255, 255, 0.05)',
                                                border: '1px solid rgba(255, 255, 255, 0.12)',
                                                color: '#fff',
                                                fontSize: '12px',
                                                boxSizing: 'border-box'
                                            }}
                                        />
                                    </div>
                                </div>

                                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                                    <input
                                        type="text"
                                        value={fbOverall}
                                        onChange={e => setFbOverall(e.target.value)}
                                        placeholder="Overall feedback comment on how this agent performs..."
                                        style={{
                                            flex: 1,
                                            padding: '9px 12px',
                                            borderRadius: '8px',
                                            background: 'rgba(255, 255, 255, 0.05)',
                                            border: '1px solid rgba(255, 255, 255, 0.12)',
                                            color: '#fff',
                                            fontSize: '12px'
                                        }}
                                    />
                                    <button
                                        type="submit"
                                        disabled={sendingFeedback}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '6px',
                                            background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
                                            border: 'none',
                                            color: '#fff',
                                            padding: '9px 18px',
                                            borderRadius: '8px',
                                            fontSize: '12px',
                                            fontWeight: '600',
                                            cursor: sendingFeedback ? 'not-allowed' : 'pointer',
                                            boxShadow: '0 4px 12px rgba(139, 92, 246, 0.35)',
                                            flexShrink: 0
                                        }}
                                    >
                                        <Send size={13} />
                                        {sendingFeedback ? 'Submitting...' : 'Send Feedback'}
                                    </button>
                                </div>

                                {feedbackSuccess && (
                                    <div style={{ fontSize: '12px', color: '#34d399', marginTop: '8px' }}>✓ {feedbackSuccess}</div>
                                )}
                                {feedbackError && (
                                    <div style={{ fontSize: '12px', color: '#f87171', marginTop: '8px' }}>{feedbackError}</div>
                                )}
                            </form>
                        ) : (
                            <div style={{
                                padding: '16px',
                                borderRadius: '10px',
                                background: 'rgba(239, 68, 68, 0.08)',
                                border: '1px solid rgba(239, 68, 68, 0.25)',
                                textAlign: 'center',
                                color: '#cbd5e1',
                                fontSize: '13px'
                            }}>
                                <Lock size={20} color="#f87171" style={{ margin: '0 auto 6px', display: 'block' }} />
                                <strong style={{ color: '#f87171' }}>Client Security Restriction:</strong> Only registered clients can submit structured operational feedback (improvements & problems faced).
                                <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px' }}>
                                    You can view all client feedback above, or post in the <strong>Comments</strong> tab which is open to everyone!
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* ========================================================================= */}
                {/* 3. RATINGS TAB (Restricted to CLIENTS ONLY - 5 Star Max)                   */}
                {/* ========================================================================= */}
                {activeSection === 'RATINGS' && (
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                            <div>
                                <h4 style={{ margin: 0, fontSize: '15px', color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <Star size={17} fill="#fbbf24" color="#fbbf24" /> Client 5-Star Ratings
                                </h4>
                                <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                                    Individual verified client ratings on a 1-to-5 star scale.
                                </span>
                            </div>
                            <span style={{
                                fontSize: '11px',
                                color: isClient ? '#34d399' : '#f87171',
                                background: isClient ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                                border: `1px solid ${isClient ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
                                padding: '3px 8px',
                                borderRadius: '6px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                            }}>
                                {isClient ? <CheckCircle2 size={12} /> : <Lock size={12} />}
                                {isClient ? 'Client Rating Enabled' : 'Client Only (Protected)'}
                            </span>
                        </div>

                        {/* Overall Rating & Breakdown */}
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                            gap: '16px',
                            background: 'rgba(255, 255, 255, 0.03)',
                            border: '1px solid rgba(255, 255, 255, 0.08)',
                            borderRadius: '12px',
                            padding: '16px 20px',
                            marginBottom: '16px'
                        }}>
                            {/* Score Display */}
                            <div style={{ textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.08)', paddingRight: '15px' }}>
                                <div style={{ fontSize: '38px', fontWeight: '800', color: '#f8fafc', lineHeight: 1 }}>
                                    {engagement.averageRating}
                                    <span style={{ fontSize: '18px', color: '#94a3b8', fontWeight: '500' }}> / 5.0</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'center', gap: '3px', margin: '6px 0' }}>
                                    {[1, 2, 3, 4, 5].map(star => (
                                        <Star
                                            key={star}
                                            size={18}
                                            fill={star <= Math.round(engagement.averageRating) ? '#fbbf24' : 'none'}
                                            color="#fbbf24"
                                        />
                                    ))}
                                </div>
                                <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                                    Based on <strong>{(engagement.ratings || []).length}</strong> client ratings
                                </div>
                            </div>

                            {/* Breakdown Bars */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                {[5, 4, 3, 2, 1].map(num => {
                                    const total = (engagement.ratings || []).length;
                                    const count = ratingCounts[num] || 0;
                                    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                                    return (
                                        <div key={num} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px' }}>
                                            <span style={{ width: '38px', color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: '3px' }}>
                                                {num} <Star size={11} fill="#fbbf24" color="#fbbf24" />
                                            </span>
                                            <div style={{ flex: 1, height: '6px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '3px', overflow: 'hidden' }}>
                                                <div style={{ width: `${pct}%`, height: '100%', background: num >= 4 ? '#10b981' : num === 3 ? '#f59e0b' : '#ef4444' }} />
                                            </div>
                                            <span style={{ width: '28px', color: '#94a3b8', textAlign: 'right' }}>
                                                {count}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Individual Client Rating Section */}
                        {isClient ? (
                            <div style={{
                                background: 'rgba(245, 158, 11, 0.08)',
                                border: '1px solid rgba(245, 158, 11, 0.25)',
                                borderRadius: '12px',
                                padding: '16px',
                                marginBottom: '16px'
                            }}>
                                <div style={{ fontSize: '13px', fontWeight: '700', color: '#fbbf24', marginBottom: '8px' }}>
                                    Your Rating as a Client ({effectiveClientId || 'CLI-1001'})
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap', marginBottom: '10px' }}>
                                    {/* Star Selectors (1 to 5) */}
                                    <div style={{ display: 'flex', gap: '6px' }}>
                                        {[1, 2, 3, 4, 5].map(star => {
                                            const active = star <= (hoverStar || selectedStar);
                                            return (
                                                <button
                                                    type="button"
                                                    key={star}
                                                    onClick={() => setSelectedStar(star)}
                                                    onMouseEnter={() => setHoverStar(star)}
                                                    onMouseLeave={() => setHoverStar(0)}
                                                    style={{
                                                        background: 'none',
                                                        border: 'none',
                                                        cursor: 'pointer',
                                                        padding: '2px',
                                                        transform: active ? 'scale(1.2)' : 'scale(1)',
                                                        transition: 'transform 0.15s ease'
                                                    }}
                                                    title={`${star} Star${star > 1 ? 's' : ''}`}
                                                >
                                                    <Star
                                                        size={26}
                                                        fill={active ? '#fbbf24' : 'none'}
                                                        color="#fbbf24"
                                                    />
                                                </button>
                                            );
                                        })}
                                    </div>
                                    <span style={{ fontSize: '12px', fontWeight: '600', color: '#fbbf24' }}>
                                        {ratingDescriptions[hoverStar || selectedStar]}
                                    </span>
                                </div>

                                <div style={{ display: 'flex', gap: '10px' }}>
                                    <input
                                        type="text"
                                        value={ratingNote}
                                        onChange={e => setRatingNote(e.target.value)}
                                        placeholder="Optional review note (e.g. 'Very accurate and fast', 'Great ROI')..."
                                        style={{
                                            flex: 1,
                                            padding: '8px 12px',
                                            borderRadius: '8px',
                                            background: 'rgba(0,0,0,0.35)',
                                            border: '1px solid rgba(255,255,255,0.12)',
                                            color: '#fff',
                                            fontSize: '12px'
                                        }}
                                    />
                                    <button
                                        type="button"
                                        onClick={handleSendRating}
                                        disabled={submittingRating}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '6px',
                                            background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                                            border: 'none',
                                            color: '#fff',
                                            padding: '8px 16px',
                                            borderRadius: '8px',
                                            fontSize: '12px',
                                            fontWeight: '700',
                                            cursor: submittingRating ? 'not-allowed' : 'pointer',
                                            boxShadow: '0 4px 12px rgba(245, 158, 11, 0.35)',
                                            flexShrink: 0
                                        }}
                                    >
                                        <Star size={13} fill="#fff" />
                                        {submittingRating ? 'Saving...' : 'Submit / Update Rating'}
                                    </button>
                                </div>

                                {ratingSuccess && (
                                    <div style={{ fontSize: '12px', color: '#34d399', marginTop: '6px' }}>✓ {ratingSuccess}</div>
                                )}
                                {ratingError && (
                                    <div style={{ fontSize: '12px', color: '#f87171', marginTop: '6px' }}>{ratingError}</div>
                                )}
                            </div>
                        ) : (
                            <div style={{
                                padding: '14px',
                                borderRadius: '10px',
                                background: 'rgba(239, 68, 68, 0.08)',
                                border: '1px solid rgba(239, 68, 68, 0.25)',
                                textAlign: 'center',
                                color: '#cbd5e1',
                                fontSize: '13px',
                                marginBottom: '16px'
                            }}>
                                <Lock size={18} color="#f87171" style={{ margin: '0 auto 4px', display: 'block' }} />
                                <strong style={{ color: '#f87171' }}>Client Security Restriction:</strong> Only verified Clients can rate agents on the 5-star scale.
                            </div>
                        )}

                        {/* List of Client Ratings */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '240px', overflowY: 'auto' }}>
                            <div style={{ fontSize: '12px', color: '#94a3b8', fontWeight: '600', marginBottom: '2px' }}>
                                Verified Client Ratings ({ (engagement.ratings || []).length })
                            </div>
                            {(engagement.ratings || []).map((item, idx) => (
                                <div
                                    key={item.id || idx}
                                    style={{
                                        background: 'rgba(255, 255, 255, 0.03)',
                                        border: '1px solid rgba(255, 255, 255, 0.08)',
                                        borderRadius: '8px',
                                        padding: '10px 14px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        gap: '12px'
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <div style={{
                                            width: '26px',
                                            height: '26px',
                                            borderRadius: '50%',
                                            background: 'rgba(245, 158, 11, 0.2)',
                                            color: '#fbbf24',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontSize: '11px',
                                            fontWeight: '700'
                                        }}>
                                            {item.authorName ? item.authorName.charAt(0).toUpperCase() : 'C'}
                                        </div>
                                        <div>
                                            <div style={{ fontSize: '12px', fontWeight: '600', color: '#f8fafc' }}>
                                                {item.authorName}
                                                <span style={{ fontSize: '10px', color: '#93c5fd', marginLeft: '6px' }}>
                                                    (Client)
                                                </span>
                                            </div>
                                            {item.reviewNote && (
                                                <div style={{ fontSize: '11px', color: '#cbd5e1' }}>
                                                    {item.reviewNote}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', alignItems: 'center', gap: '2px', background: 'rgba(245, 158, 11, 0.1)', padding: '3px 8px', borderRadius: '6px', border: '1px solid rgba(245, 158, 11, 0.25)' }}>
                                        {[1, 2, 3, 4, 5].map(s => (
                                            <Star
                                                key={s}
                                                size={12}
                                                fill={s <= Number(item.rating) ? '#fbbf24' : 'none'}
                                                color="#fbbf24"
                                            />
                                        ))}
                                        <span style={{ fontSize: '11px', fontWeight: '700', color: '#fbbf24', marginLeft: '4px' }}>
                                            {item.rating}.0
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AgentFeedbackSection;
