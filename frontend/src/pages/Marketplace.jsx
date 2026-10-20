import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, BrainCircuit, Layout, Users, Package, Clock, DollarSign, CheckCircle, Github, Award, Star, MessageSquare, X, Bot, Cpu, Zap, Layers, ShieldCheck, ArrowRight, ExternalLink, Sparkles, FileText, Activity, Image, Video, Film, UploadCloud, Trash2, Maximize2, Play, Eye, RefreshCw, Link as LinkIcon, Calendar, Radio, CheckCircle2, History, Building2, Briefcase, Plus, Edit3, Check, Folder, Server, Globe, HardDrive, FileCode, Lock, Unlock, Copy, Database, ChevronLeft, ChevronRight } from 'lucide-react'
import API_BASE_URL from '../config/api'
import MediaUploadModal from '../components/MediaUploadModal'
import AgentFeedbackSection from '../components/AgentFeedbackSection'
import { fetchAgentReputation, sendHeartbeat } from '../services/telemetry'

import { defaultAgents } from '../utils/defaultAgents'

const getYouTubeEmbedUrl = (url) => {
    if (!url || typeof url !== 'string') return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? `https://www.youtube.com/embed/${match[2]}` : null;
};

const formatMediaSrc = (url) => {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:') || url.startsWith('data:')) {
        return url;
    }
    return `${API_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
};

// Formats display title from AGENT_MASTER_REGISTRY row
const getAgentDisplayName = (agent) => {
    if (!agent) return 'AI Agent';
    if (agent.AGENT_NAME && agent.AGENT_NAME !== 'index' && agent.AGENT_NAME !== agent.FILENAME) {
        return agent.AGENT_NAME;
    }
    if (agent.FILENAME) {
        const clean = agent.FILENAME.replace(/\.html$/i, '').replace(/_\d{8}_\d{6}$/, '').replace(/_/g, ' ');
        if (clean && clean.toLowerCase() !== 'index') {
            return clean.charAt(0).toUpperCase() + clean.slice(1);
        }
    }
    return agent.AIA_AGENT_NAME || agent.AGENT_NAME || (agent.ID ? `Agent #${agent.ID}` : 'AI Agent');
};

// Formats live launch URL from AGENT_MASTER_REGISTRY (PUBLIC_URL or FILENAME)
const getAgentLaunchUrl = (agent) => {
    if (!agent) return null;
    let rawUrl = String(agent.PUBLIC_URL || '').trim();
    if (!rawUrl && agent.FILENAME) {
        const cat = agent.CATEGORY || 'public';
        rawUrl = `/agents/public/${cat}/${agent.FILENAME}`;
    }
    if (!rawUrl && (agent.ID || agent.AIA_AGENT_ID)) {
        const cat = agent.CATEGORY || 'public';
        rawUrl = `/agents/public/${cat}/agent_${agent.ID || agent.AIA_AGENT_ID}.html`;
    }
    if (!rawUrl) return null;
    if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
        return rawUrl;
    }
    return `https://myblocks.in:11300${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;
};

// Formats timestamp from AGENT_MASTER_REGISTRY (INSRT_DTM, UPDATE_DTM)
const formatDateDtm = (dtm) => {
    if (!dtm) return 'Recently Registered';
    try {
        const d = new Date(dtm);
        if (isNaN(d.getTime())) return String(dtm);
        return d.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    } catch (e) {
        return String(dtm);
    }
};

const formatTimeDtm = (dtm) => {
    if (!dtm) return '';
    try {
        const d = new Date(dtm);
        if (isNaN(d.getTime())) return '';
        return d.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
    } catch (e) {
        return '';
    }
};

const calcServingDuration = (dtm) => {
    if (!dtm) return null;
    try {
        const start = new Date(dtm);
        if (isNaN(start.getTime())) return null;
        const now = new Date();
        const diffMs = Math.max(0, now - start);
        const diffMinutes = Math.floor(diffMs / (1000 * 60));
        const diffHours = Math.floor(diffMinutes / 60);
        const diffDays = Math.floor(diffHours / 24);
        const diffMonths = Math.floor(diffDays / 30.4375);
        const diffYears = Math.floor(diffDays / 365.25);

        let primary = '';
        let secondary = '';
        if (diffMinutes < 5) {
            primary = 'Just Now';
            secondary = 'Added just now';
        } else if (diffMinutes < 60) {
            primary = `${diffMinutes} Mins`;
            secondary = `${diffMinutes} min${diffMinutes === 1 ? '' : 's'} ago`;
        } else if (diffHours < 24) {
            primary = `${diffHours} ${diffHours === 1 ? 'Hour' : 'Hours'}`;
            secondary = `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
        } else if (diffDays === 1) {
            primary = '1 Day';
            secondary = '1 day ago';
        } else if (diffDays < 30) {
            primary = `${diffDays} Days`;
            secondary = `${diffDays} days ago`;
        } else if (diffMonths === 1) {
            primary = '1 Month';
            secondary = '1 month ago';
        } else if (diffMonths < 12) {
            primary = `${diffMonths} Months`;
            secondary = `${diffMonths} months ago`;
        } else {
            primary = `${diffYears} ${diffYears === 1 ? 'Year' : 'Years'}`;
            secondary = `${diffYears} years ago`;
        }
        return { primary, secondary };
    } catch (e) {
        return null;
    }
};

const defaultAgentMediaMap = {};
const ALLOWED_MEDIA_TYPES_ALL = ['IMAGE', 'VIDEO'];
const ALLOWED_MEDIA_TYPES_IMG = ['IMAGE'];

const getInitialAgents = () => {
    try {
        const cached = localStorage.getItem('agentvise_cached_agents');
        if (cached) {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
    } catch (e) { }
    return defaultAgents;
};

const Marketplace = ({ auth }) => {
    const navigate = useNavigate()
    const [activeTab, setActiveTab] = useState('agents') // 'agents', 'apps', 'experts', 'history'
    const [loading, setLoading] = useState(false) // Instant 0ms load!
    const [searchTerm, setSearchTerm] = useState('')
    const [selectedAgentDetails, setSelectedAgentDetails] = useState(null)
    const [selectedAppDetails, setSelectedAppDetails] = useState(null)

    // Media states for individual agents and apps
    const [agentMediaMap, setAgentMediaMap] = useState(() => {
        try {
            const saved = localStorage.getItem('agentvise_agents_media');
            return saved ? JSON.parse(saved) : {};
        } catch (e) {
            return {};
        }
    })
    const [mediaModal, setMediaModal] = useState(null) // { agent, type: 'IMAGE'|'VIDEO', targetType: 'AGENT'|'APP' }
    const [previewMediaZoom, setPreviewMediaZoom] = useState(null) // { url, caption, id, targetId, mediaType } | string | null
    const [zoomEditingCaption, setZoomEditingCaption] = useState(false)
    const [zoomCaptionText, setZoomCaptionText] = useState('')
    const [savingZoomCaption, setSavingZoomCaption] = useState(false)
    const [activeImageIndex, setActiveImageIndex] = useState(0)
    const [activeVideoIndex, setActiveVideoIndex] = useState(0)

    useEffect(() => {
        setActiveImageIndex(0);
        setActiveVideoIndex(0);
    }, [selectedAgentDetails, selectedAppDetails]);

    // Real-time Agent Reputation & Telemetry state
    const [agentReputation, setAgentReputation] = useState(null)
    const [loadingReputation, setLoadingReputation] = useState(false)
    const [appReputation, setAppReputation] = useState(null)
    const [loadingAppReputation, setLoadingAppReputation] = useState(false)

    // Data states
    const [agents, setAgents] = useState(getInitialAgents)
    const [apps, setApps] = useState([])
    const [experts, setExperts] = useState([])
    const [history, setHistory] = useState([])

    const [hireForm, setHireForm] = useState({ targetId: '' })
    const [categories, setCategories] = useState(['All', 'Startups', 'Pindex', 'Bindex', 'Cindex', 'Hotel', 'api'])
    const [selectedCategory, setSelectedCategory] = useState('All')
    const [hiringModal, setHiringModal] = useState(null) // { expert, type: 'AGENT'|'APP' }
    const [reviewModal, setReviewModal] = useState(null) // expert object
    const [reviewsData, setReviewsData] = useState([])

    // Job Roles feature
    const [allCategories, setAllCategories] = useState([])
    const [jobRoles, setJobRoles] = useState([])
    const [selectedJobCategory, setSelectedJobCategory] = useState(null)
    const [generatingAgent, setGeneratingAgent] = useState(null) // role_id being generated for
    const [draftRoles, setDraftRoles] = useState([])
    const [generatingRoles, setGeneratingRoles] = useState(false)
    const [showAddRoleModal, setShowAddRoleModal] = useState(false)
    const [editingRole, setEditingRole] = useState(null)
    const [newRoleForm, setNewRoleForm] = useState({ role_name: '', manual_hours_per_week: 40, average_monthly_salary_inr: 30000, manual_tasks: '' })

    // Role-based Access Control
    const token = auth?.token || localStorage.getItem('token')
    const userRole = token ? (auth?.role || localStorage.getItem('role') || 'USER') : 'GUEST'
    const isAdmin = userRole === 'ADMIN'
    const isUser = userRole === 'USER'
    const isClient = userRole === 'CLIENT'
    const clientId = localStorage.getItem('clientId') || auth?.user?.clientId || (isClient ? 'CLI-1001' : null)

    // Role Permissions:
    // 1. Admin: all permissions to do anything.
    // 2. Client: can only go through agents and see which agent is applicable for their business.
    // 3. User: permission to add new agents, add/change image, change demo walkthrough videos, and remove media.
    const canAddAgents = isAdmin || isUser
    const canAddOrChangeImage = isAdmin || isUser
    const canManageVideos = isAdmin || isUser // Demo video uploads/changes allowed for Admin and User
    const canDeleteMedia = isAdmin || isUser // Media deletion allowed for Admin and User
    const canManageJobRoles = isAdmin
    const canHireExperts = isAdmin

    // Add New Agent Modal State (for ADMIN & USER, aligned with AGENT_MASTER_REGISTRY schema)
    const [showAddAgentModal, setShowAddAgentModal] = useState(false)
    const [addingAgent, setAddingAgent] = useState(false)
    const [addAgentError, setAddAgentError] = useState('')
    const [newAgentForm, setNewAgentForm] = useState({
        name: '',
        category: 'Startups',
        description: '',
        filename: '',
        public_url: '',
        file_size_kb: 0,
        has_backend: true,
        is_public: true,
        verified: false,
        qa_status: false,
        imageUrl: ''
    })
    const [newAgentImageFile, setNewAgentImageFile] = useState(null)
    const [newAgentImagePreview, setNewAgentImagePreview] = useState(null)

    // QA Status & Verification Map (persists across agents for Admin & User management)
    const [agentQaStatusMap, setAgentQaStatusMap] = useState(() => {
        try {
            const stored = localStorage.getItem('agentvise_agent_qa_status_map');
            return stored ? JSON.parse(stored) : {};
        } catch (e) {
            return {};
        }
    });

    const getAgentQAStatus = (agent) => {
        if (!agent) return 'NOT_DONE';
        const aid = Number(agent.ID || agent.AIA_AGENT_ID || agent.id);
        if (agentQaStatusMap[aid] !== undefined) {
            const mapped = agentQaStatusMap[aid];
            return (mapped === 'YES' || mapped === 1 || mapped === '1' || mapped === 'DONE' || mapped === true) ? 'DONE' : 'NOT_DONE';
        }
        // 1. Retrieve directly from AGENT_MASTER_REGISTRY.QA_STATUS column
        const raw = agent.QA_STATUS !== undefined ? agent.QA_STATUS : agent.qa_status;
        if (raw !== undefined && raw !== null) {
            return (raw === 1 || raw === '1' || raw === true || String(raw).toUpperCase() === 'DONE' || String(raw).toUpperCase() === 'PASSED' || String(raw).toUpperCase() === 'YES') ? 'DONE' : 'NOT_DONE';
        }
        // 2. Fallback to VERIFIED column if QA_STATUS was null
        if (agent.VERIFIED !== undefined && agent.VERIFIED !== null) {
            return String(agent.VERIFIED).toUpperCase() === 'YES' ? 'DONE' : 'NOT_DONE';
        }
        return 'NOT_DONE';
    };

    const handleToggleQAStatus = async (agent) => {
        if (!agent) return;
        const aid = Number(agent.ID || agent.AIA_AGENT_ID || agent.id);
        const current = getAgentQAStatus(agent);
        const nextStatus = current === 'DONE' ? 'NOT_DONE' : 'DONE';
        const nextNum = nextStatus === 'DONE' ? 1 : 0;
        const nextVerified = nextStatus === 'DONE' ? 'YES' : 'NO';

        // Update local map state and persist
        setAgentQaStatusMap(prev => {
            const updated = { ...prev, [aid]: nextStatus };
            try { localStorage.setItem('agentvise_agent_qa_status_map', JSON.stringify(updated)); } catch (e) {}
            return updated;
        });

        // Update selectedAgentDetails if currently open
        if (selectedAgentDetails && Number(selectedAgentDetails.ID || selectedAgentDetails.AIA_AGENT_ID || selectedAgentDetails.id) === aid) {
            setSelectedAgentDetails(prev => ({
                ...prev,
                QA_STATUS: nextNum,
                qa_status: nextStatus,
                VERIFIED: nextVerified,
                verified: nextVerified
            }));
        }

        // Update agents array in memory
        setAgents(prev => prev.map(a => {
            const currId = Number(a.ID || a.AIA_AGENT_ID || a.id);
            if (currId === aid) {
                return { ...a, QA_STATUS: nextNum, qa_status: nextStatus, VERIFIED: nextVerified, verified: nextVerified };
            }
            return a;
        }));

        // Send to backend endpoint directly persisting into MySQL AGENT_MASTER_REGISTRY.VERIFIED column
        try {
            const currentToken = localStorage.getItem('token');
            await fetch(`${API_BASE_URL}/api/agents/${aid}/qa-status`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${currentToken}`
                },
                body: JSON.stringify({
                    qa_status: nextNum,
                    QA_STATUS: nextNum,
                    verified: nextVerified,
                    VERIFIED: nextVerified
                })
            });
        } catch (err) {
            console.warn('Backend AGENT_MASTER_REGISTRY verification sync notice:', err.message);
        }
    };

    const handleCreateAgent = async (e) => {
        e.preventDefault()
        if (!newAgentForm.name.trim()) {
            setAddAgentError('Agent name is required')
            return
        }
        if (!newAgentForm.description.trim()) {
            setAddAgentError('Agent description is required')
            return
        }
        setAddingAgent(true)
        setAddAgentError('')
        try {
            const currentToken = localStorage.getItem('token')
            const isVerified = newAgentForm.verified || newAgentForm.qa_status;
            const qaValNum = isVerified ? 1 : 0;
            const qaValStr = isVerified ? 'DONE' : 'NOT_DONE';
            const verifiedVal = isVerified ? 'YES' : 'NO';

            const payload = {
                name: newAgentForm.name.trim(),
                agent_name: newAgentForm.name.trim(),
                category: newAgentForm.category,
                description: newAgentForm.description.trim(),
                agent_summary: newAgentForm.description.trim(),
                filename: newAgentForm.filename.trim() || undefined,
                public_url: newAgentForm.public_url.trim() || undefined,
                file_size_kb: parseFloat(newAgentForm.file_size_kb) || 0,
                has_backend: newAgentForm.has_backend ? 1 : 0,
                is_public: newAgentForm.is_public ? 1 : 0,
                verified: verifiedVal,
                VERIFIED: verifiedVal,
                qa_status: qaValNum,
                QA_STATUS: qaValNum,
                imageUrl: newAgentForm.imageUrl.trim()
            };

            const res = await fetch(`${API_BASE_URL}/api/agents`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${currentToken}`
                },
                body: JSON.stringify(payload)
            })
            const data = await res.json()
            if (!res.ok) {
                throw new Error(data.error || 'Failed to create agent')
            }

            const createdAgent = data.agent
            const createdId = createdAgent?.ID || createdAgent?.AIA_AGENT_ID || createdAgent?.id;

            if (createdId) {
                setAgentQaStatusMap(prev => {
                    const updated = { ...prev, [createdId]: qaValStr };
                    try { localStorage.setItem('agentvise_agent_qa_status_map', JSON.stringify(updated)); } catch (e) {}
                    return updated;
                });
            }

            // If a file was selected for the image, upload it
            if (newAgentImageFile && createdId) {
                try {
                    const formData = new FormData()
                    formData.append('image', newAgentImageFile)
                    const mediaRes = await fetch(`${API_BASE_URL}/api/agents/${createdId}/media`, {
                        method: 'POST',
                        headers: { 'Authorization': `Bearer ${currentToken}` },
                        body: formData
                    })
                    if (mediaRes.ok) {
                        const mediaData = await mediaRes.json()
                        if (mediaData.media?.image_url) {
                            setAgentMediaMap(prev => {
                                const updated = { ...prev, [createdId]: mediaData.media }
                                try { localStorage.setItem('agentvise_agents_media', JSON.stringify(updated)) } catch (e) {}
                                return updated
                            })
                        }
                    }
                } catch (imgErr) {
                    console.warn('Image upload error after agent creation:', imgErr)
                }
            } else if (newAgentForm.imageUrl && createdId) {
                setAgentMediaMap(prev => {
                    const updated = {
                        ...prev,
                        [createdId]: {
                            image_url: newAgentForm.imageUrl.trim(),
                            video_url: null
                        }
                    }
                    try { localStorage.setItem('agentvise_agents_media', JSON.stringify(updated)) } catch (e) {}
                    return updated
                })
            }

            // Update agents state in real-time
            setAgents(prev => [createdAgent, ...prev])
            setShowAddAgentModal(false)
            setNewAgentForm({
                name: '',
                category: 'Startups',
                description: '',
                filename: '',
                public_url: '',
                file_size_kb: 0,
                has_backend: true,
                is_public: true,
                verified: false,
                qa_status: false,
                imageUrl: ''
            })
            setNewAgentImageFile(null)
            setNewAgentImagePreview(null)
            alert(`AI Agent "${getAgentDisplayName(createdAgent)}" added successfully to AGENT_MASTER_REGISTRY! (Verified: ${verifiedVal})`)
        } catch (err) {
            setAddAgentError(err.message || 'Error creating agent in AGENT_MASTER_REGISTRY')
        } finally {
            setAddingAgent(false)
        }
    }

    // Client Request & Interest State
    const [clientRequestedAgents, setClientRequestedAgents] = useState([])
    const [requestingAgentId, setRequestingAgentId] = useState(null)
    const [clientFilter, setClientFilter] = useState('all') // 'all' | 'requested'

    useEffect(() => {
        fetchAllData()
    }, [])

    // Load Client Requested Agents
    useEffect(() => {
        if (isClient && clientId) {
            fetch(`${API_BASE_URL}/api/clients/my-requests?clientId=${encodeURIComponent(clientId)}`)
                .then(res => res.json())
                .then(data => {
                    if (data && Array.isArray(data.requestedAgents)) {
                        setClientRequestedAgents(data.requestedAgents.map(Number));
                    }
                })
                .catch(err => console.error('Error fetching client requests:', err));
        }
    }, [isClient, clientId])

    const handleRequestAgent = async (agent) => {
        const aid = Number(agent.AIA_AGENT_ID || agent.id || agent.ID);
        const aname = agent.AIA_AGENT_NAME || agent.name || 'AI Agent';
        const cid = clientId || 'CLI-1001';
        setRequestingAgentId(aid);
        try {
            const res = await fetch(`${API_BASE_URL}/api/clients/express-interest`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    clientId: cid,
                    agentId: aid,
                    agentName: aname
                })
            });
            const data = await res.json();
            if (res.ok) {
                setClientRequestedAgents(prev => Array.from(new Set([...prev, aid])));
            } else {
                alert(data.error || 'Failed to record agent request');
            }
        } catch (e) {
            console.error('Request agent error:', e);
        } finally {
            setRequestingAgentId(null);
        }
    };


    // Real-time Agent Reputation & Telemetry Polling
    useEffect(() => {
        if (!selectedAgentDetails) {
            setAgentReputation(null);
            return;
        }
        const agentId = selectedAgentDetails.AIA_AGENT_ID || selectedAgentDetails.id || selectedAgentDetails.ID;
        if (!agentId) return;

        setLoadingReputation(true);
        // Send initial heartbeat for viewing this agent
        sendHeartbeat(agentId, '/marketplace');

        // Fetch agent media on demand for this agent
        fetchWithTimeout(`${API_BASE_URL}/api/agents/${agentId}/media`, 5000).then(m => {
            if (m && (m.images?.length > 0 || m.videos?.length > 0 || m.image_url || m.video_url)) {
                setAgentMediaMap(prev => {
                    const updated = { ...prev, [agentId]: m, [String(agentId)]: m };
                    try { localStorage.setItem('agentvise_agents_media', JSON.stringify(updated)); } catch (e) {}
                    return updated;
                });
            }
        }).catch(() => {});

        const loadReputation = async () => {
            try {
                const rep = await fetchAgentReputation(agentId, 'AGENT');
                if (rep) setAgentReputation(rep);
            } catch (err) {
                console.error('Error fetching agent reputation:', err);
            } finally {
                setLoadingReputation(false);
            }
        };

        loadReputation();

        // Real-time interval polling every 5s while modal is active
        const interval = setInterval(() => {
            sendHeartbeat(agentId, '/marketplace');
            loadReputation();
        }, 5000);

        return () => {
            clearInterval(interval);
            sendHeartbeat(null, '/marketplace');
        };
    }, [selectedAgentDetails]);

    // Real-time Application Reputation & Telemetry Polling
    useEffect(() => {
        if (!selectedAppDetails) {
            setAppReputation(null);
            return;
        }
        const appId = selectedAppDetails.ID || selectedAppDetails.id;
        if (!appId) return;

        setLoadingAppReputation(true);
        sendHeartbeat(appId, '/marketplace');

        const loadAppReputation = async () => {
            try {
                const rep = await fetchAgentReputation(appId, 'APP');
                if (rep) setAppReputation(rep);
            } catch (err) {
                console.error('Error fetching app reputation:', err);
            } finally {
                setLoadingAppReputation(false);
            }
        };

        loadAppReputation();

        const interval = setInterval(() => {
            sendHeartbeat(appId, '/marketplace');
            loadAppReputation();
        }, 5000);

        return () => {
            clearInterval(interval);
            sendHeartbeat(null, '/marketplace');
        };
    }, [selectedAppDetails]);

    const handleHireExpert = async (e) => {
        e.preventDefault()
        const token = localStorage.getItem('token')
        if (!token) {
            alert('Please login to hire an expert')
            return
        }

        const isCustom = hireForm.targetId === 'CUSTOM'
        const target = isCustom ? null : (hiringModal.type === 'AGENT' ? agents : apps).find(i => (i.AIA_AGENT_ID || i.ID).toString() === hireForm.targetId)

        try {
            const response = await fetch(`${API_BASE_URL}/api/contracts`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({
                    expertId: hiringModal.expert._id,
                    expertName: hiringModal.expert.name,
                    targetType: hiringModal.type,
                    targetId: hireForm.targetId,
                    targetName: isCustom ? `Custom: ${hireForm.customName}` : (target ? (target.AIA_AGENT_NAME || target.APP_NAME) : 'General Consultation'),
                    price: hiringModal.expert.billing_info
                })
            })
            if (response.ok) {
                alert('Implementation request sent to expert!')
                setHiringModal(null)
                setHireForm({ targetId: '' })
            }
        } catch (err) { console.error(err) }
    }

    const fetchWithTimeout = async (url, timeoutMs = 15000) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const res = await fetch(url, { signal: controller.signal });
            clearTimeout(timer);
            if (!res.ok) return null;
            return await res.json();
        } catch (e) {
            clearTimeout(timer);
            return null;
        }
    };

    const fetchAllData = async () => {
        // Fetch agents from AGENT_MASTER_REGISTRY (400+ total rows)
        fetchWithTimeout(`${API_BASE_URL}/api/marketplace`, 15000).then(agentsRes => {
            if (Array.isArray(agentsRes) && agentsRes.length > 0) {
                setAgents(agentsRes);
                try {
                    localStorage.setItem('agentvise_cached_agents', JSON.stringify(agentsRes));
                } catch (e) { }

                // Dynamically populate categories filter from AGENT_MASTER_REGISTRY table columns
                const registryCats = ['All', ...new Set(agentsRes.map(a => a.CATEGORY || a.BUS_CATEGORY).filter(Boolean))];
                setCategories(registryCats);
            }
        }).catch(err => console.warn('Marketplace agents fetch notice:', err));

        // Fetch categories to populate job roles and app filters
        fetchWithTimeout(`${API_BASE_URL}/api/categories`, 8000).then(catsRes => {
            if (Array.isArray(catsRes) && catsRes.length > 0) {
                setAllCategories(catsRes);
            }
        });

        // Fetch other tabs concurrently in the background
        fetchWithTimeout(`${API_BASE_URL}/api/marketplace/apps`, 3500).then(appsRes => {
            if (Array.isArray(appsRes)) setApps(appsRes);
        });

        fetchWithTimeout(`${API_BASE_URL}/api/experts`, 3500).then(expertsRes => {
            if (Array.isArray(expertsRes)) setExperts(expertsRes);
        });

        fetchWithTimeout(`${API_BASE_URL}/api/marketplace/implementations`, 3500).then(implRes => {
            if (Array.isArray(implRes)) setHistory(implRes);
        });

        // Fetch agent and app media mappings
        fetchWithTimeout(`${API_BASE_URL}/api/agents/media`, 3000).then(mediaRes => {
            if (mediaRes && typeof mediaRes === 'object') {
                setAgentMediaMap(prev => {
                    const merged = { ...prev, ...mediaRes };
                    try {
                        localStorage.setItem('agentvise_agents_media', JSON.stringify(merged));
                    } catch (e) {}
                    return merged;
                });
            }
        });
    }

    const getAgentMedia = (item, type = 'AGENT') => {
        if (!item) return { image_url: null, video_url: null, images: [], videos: [] };
        const id = item.ID || item.AIA_AGENT_ID || item.id;
        const saved = agentMediaMap[id] || agentMediaMap[String(id)] || (item.AIA_AGENT_ID && (agentMediaMap[item.AIA_AGENT_ID] || agentMediaMap[String(item.AIA_AGENT_ID)])) || (item.ID && (agentMediaMap[item.ID] || agentMediaMap[String(item.ID)])) || defaultAgentMediaMap[id] || {};

        let images = Array.isArray(saved.images) ? [...saved.images] : [];
        let videos = Array.isArray(saved.videos) ? [...saved.videos] : [];

        if (saved.image_url && images.length === 0) {
            images.push({
                id: 'legacy-img-1',
                url: saved.image_url,
                caption: saved.image_caption || ''
            });
        }
        if (saved.video_url && videos.length === 0) {
            videos.push({
                id: 'legacy-vid-1',
                url: saved.video_url,
                caption: saved.video_caption || ''
            });
        }

        return {
            ...saved,
            image_url: images.length > 0 ? images[0].url : (saved.image_url || null),
            video_url: videos.length > 0 ? videos[0].url : (saved.video_url || null),
            images,
            videos
        };
    };

    const handleSaveMedia = async (targetId, mediaType, payload) => {
        if (!targetId || !payload) return;
        const currentToken = localStorage.getItem('token');
        const authHeaders = currentToken ? { 'Authorization': `Bearer ${currentToken}` } : {};

        // 1. Action to update comment/caption
        if (payload.action === 'UPDATE_CAPTION') {
            try {
                const res = await fetch(`${API_BASE_URL}/api/agents/${targetId}/media/caption`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json', ...authHeaders },
                    body: JSON.stringify({
                        mediaType,
                        mediaId: payload.mediaId,
                        caption: payload.caption
                    })
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data.media) {
                        setAgentMediaMap(prev => {
                            const updatedMap = { ...prev, [targetId]: data.media };
                            localStorage.setItem('agentvise_agents_media', JSON.stringify(updatedMap));
                            return updatedMap;
                        });
                        return data.media;
                    }
                }
            } catch (err) {
                console.warn('Backend update caption failed, using local update:', err);
            }
            // Local fallback for caption
            const existing = getAgentMedia({ id: targetId });
            const list = mediaType === 'VIDEO' ? existing.videos : existing.images;
            const item = list.find(m => m.id === payload.mediaId || m.url === payload.mediaId);
            if (item) item.caption = payload.caption;
            setAgentMediaMap(prev => {
                const updatedMap = { ...prev, [targetId]: existing };
                localStorage.setItem('agentvise_agents_media', JSON.stringify(updatedMap));
                return updatedMap;
            });
            return existing;
        }

        // 2. Batch upload of files
        if (payload.files && payload.files.length > 0) {
            const formData = new FormData();
            formData.append('mediaType', mediaType);
            payload.files.forEach((fObj) => {
                if (mediaType === 'IMAGE') {
                    formData.append('images', fObj.file);
                } else {
                    formData.append('videos', fObj.file);
                }
                formData.append('captions[]', fObj.caption || '');
            });

            try {
                const res = await fetch(`${API_BASE_URL}/api/agents/${targetId}/media`, {
                    method: 'POST',
                    headers: authHeaders,
                    body: formData
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data.media) {
                        setAgentMediaMap(prev => {
                            const updatedMap = { ...prev, [targetId]: data.media };
                            localStorage.setItem('agentvise_agents_media', JSON.stringify(updatedMap));
                            return updatedMap;
                        });
                        return data.media;
                    }
                } else {
                    const errData = await res.json().catch(() => ({}));
                    throw new Error(errData.error || 'Upload response failed');
                }
            } catch (err) {
                console.warn('Backend upload error, fallback local preview:', err.message);
                const existing = getAgentMedia({ id: targetId });
                const newItems = payload.files.map(fObj => ({
                    id: `local-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
                    url: URL.createObjectURL(fObj.file),
                    caption: fObj.caption || '',
                    created_at: new Date().toISOString()
                }));
                const updated = {
                    ...existing,
                    images: mediaType === 'IMAGE' ? [...existing.images, ...newItems] : existing.images,
                    videos: mediaType === 'VIDEO' ? [...existing.videos, ...newItems] : existing.videos,
                    image_url: mediaType === 'IMAGE' ? (existing.images[0]?.url || newItems[0]?.url) : existing.image_url,
                    video_url: mediaType === 'VIDEO' ? (existing.videos[0]?.url || newItems[0]?.url) : existing.video_url
                };
                setAgentMediaMap(prev => {
                    const updatedMap = { ...prev, [targetId]: updated };
                    localStorage.setItem('agentvise_agents_media', JSON.stringify(updatedMap));
                    return updatedMap;
                });
                return updated;
            }
        }

        // 3. Single file upload (backward compat)
        if (payload.file) {
            const formData = new FormData();
            formData.append('mediaType', mediaType);
            if (mediaType === 'IMAGE') formData.append('images', payload.file);
            if (mediaType === 'VIDEO') formData.append('videos', payload.file);
            formData.append('caption', payload.caption || '');

            try {
                const res = await fetch(`${API_BASE_URL}/api/agents/${targetId}/media`, {
                    method: 'POST',
                    headers: authHeaders,
                    body: formData
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data.media) {
                        const updatedMap = { ...agentMediaMap, [targetId]: data.media };
                        setAgentMediaMap(updatedMap);
                        localStorage.setItem('agentvise_agents_media', JSON.stringify(updatedMap));
                        return data.media;
                    }
                }
            } catch (err) {
                console.warn('Backend upload error:', err);
            }
        }

        // 4. URL submission
        if (payload.url) {
            try {
                const res = await fetch(`${API_BASE_URL}/api/agents/${targetId}/media`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', ...authHeaders },
                    body: JSON.stringify({
                        mediaType,
                        imageUrl: mediaType === 'IMAGE' ? payload.url.trim() : undefined,
                        videoUrl: mediaType === 'VIDEO' ? payload.url.trim() : undefined,
                        caption: payload.caption || ''
                    })
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data.media) {
                        setAgentMediaMap(prev => {
                            const updatedMap = { ...prev, [targetId]: data.media };
                            localStorage.setItem('agentvise_agents_media', JSON.stringify(updatedMap));
                            return updatedMap;
                        });
                        return data.media;
                    }
                }
            } catch (err) {
                console.warn('Could not sync media URL to backend:', err);
            }
            // Local fallback
            const existing = getAgentMedia({ id: targetId });
            const newItem = {
                id: `url-${Date.now()}`,
                url: payload.url.trim(),
                caption: payload.caption || '',
                created_at: new Date().toISOString()
            };
            const updated = {
                ...existing,
                images: mediaType === 'IMAGE' ? [...existing.images, newItem] : existing.images,
                videos: mediaType === 'VIDEO' ? [...existing.videos, newItem] : existing.videos,
                image_url: mediaType === 'IMAGE' ? (existing.images[0]?.url || newItem.url) : existing.image_url,
                video_url: mediaType === 'VIDEO' ? (existing.videos[0]?.url || newItem.url) : existing.video_url
            };
            setAgentMediaMap(prev => {
                const updatedMap = { ...prev, [targetId]: updated };
                localStorage.setItem('agentvise_agents_media', JSON.stringify(updatedMap));
                return updatedMap;
            });
            return updated;
        }
    };

    const handleRemoveMedia = async (targetId, mediaType, mediaId = null) => {
        if (!targetId) return;
        const currentToken = localStorage.getItem('token');
        const authHeaders = currentToken ? { 'Authorization': `Bearer ${currentToken}` } : {};
        try {
            const url = `${API_BASE_URL}/api/agents/${targetId}/media/${mediaType.toLowerCase()}${mediaId ? `?mediaId=${encodeURIComponent(mediaId)}` : ''}`;
            const res = await fetch(url, {
                method: 'DELETE',
                headers: authHeaders
            });
            if (res.ok) {
                const data = await res.json();
                if (data.media) {
                    setAgentMediaMap(prev => {
                        const updatedMap = { ...prev, [targetId]: data.media };
                        localStorage.setItem('agentvise_agents_media', JSON.stringify(updatedMap));
                        return updatedMap;
                    });
                    return;
                }
            }
        } catch (e) {
            console.error('Delete media error:', e);
        }

        // Local fallback
        const existing = getAgentMedia({ id: targetId });
        const updated = { ...existing };
        if (mediaId) {
            if (mediaType === 'IMAGE') {
                updated.images = (updated.images || []).filter(m => m.id !== mediaId && m.url !== mediaId);
                updated.image_url = updated.images.length > 0 ? updated.images[0].url : null;
            } else {
                updated.videos = (updated.videos || []).filter(m => m.id !== mediaId && m.url !== mediaId);
                updated.video_url = updated.videos.length > 0 ? updated.videos[0].url : null;
            }
        } else {
            if (mediaType === 'IMAGE') {
                updated.images = [];
                updated.image_url = null;
            } else {
                updated.videos = [];
                updated.video_url = null;
            }
        }
        setAgentMediaMap(prev => {
            const updatedMap = { ...prev, [targetId]: updated };
            localStorage.setItem('agentvise_agents_media', JSON.stringify(updatedMap));
            return updatedMap;
        });
    };

    const handleSaveZoomCaption = async () => {
        if (!previewMediaZoom) return;
        setSavingZoomCaption(true);
        const newCaption = zoomCaptionText.trim();
        const targetId = previewMediaZoom.targetId || (selectedAgentDetails?.AIA_AGENT_ID || selectedAgentDetails?.id || selectedAppDetails?.ID || selectedAppDetails?.id);
        const mediaId = previewMediaZoom.id || previewMediaZoom.url;
        const mediaType = previewMediaZoom.mediaType || 'IMAGE';
        try {
            await handleSaveMedia(targetId, mediaType, { action: 'UPDATE_CAPTION', mediaId, caption: newCaption });
            setPreviewMediaZoom(prev => (prev ? { ...prev, caption: newCaption } : null));
            setZoomEditingCaption(false);
        } catch (err) {
            console.error('Failed to update caption in zoom modal:', err);
        } finally {
            setSavingZoomCaption(false);
        }
    };

    // Open Expanded Media Lightbox with full gallery context & navigation
    const openExpandedMedia = (initialItem, mediaType = 'IMAGE', allItems = [], targetId = null) => {
        if (!initialItem) return;
        const items = (allItems && allItems.length > 0) ? allItems : [{ ...initialItem, mediaType }];
        const idx = items.findIndex(m => (m.id && initialItem.id && m.id === initialItem.id) || (m.url && initialItem.url && m.url === initialItem.url));
        const currentIndex = idx >= 0 ? idx : 0;
        const cur = items[currentIndex];
        const effectiveType = cur.mediaType || mediaType || (cur.url?.includes('youtu') || cur.url?.endsWith('.mp4') || cur.url?.endsWith('.webm') ? 'VIDEO' : 'IMAGE');

        setPreviewMediaZoom({
            url: formatMediaSrc(cur.url),
            rawUrl: cur.url,
            caption: cur.caption || '',
            id: cur.id || cur.url,
            targetId: targetId || (selectedAgentDetails?.AIA_AGENT_ID || selectedAgentDetails?.id || selectedAppDetails?.ID || selectedAppDetails?.id),
            mediaType: effectiveType,
            items,
            currentIndex
        });
        setZoomCaptionText(cur.caption || '');
        setZoomEditingCaption(false);
    };

    // Navigate to previous / next media in expanded lightbox
    const handleNavigateExpandedMedia = (direction) => {
        if (!previewMediaZoom || !previewMediaZoom.items || previewMediaZoom.items.length <= 1) return;
        const items = previewMediaZoom.items;
        const newIndex = direction === 'next'
            ? (previewMediaZoom.currentIndex + 1) % items.length
            : (previewMediaZoom.currentIndex - 1 + items.length) % items.length;
        const nextItem = items[newIndex];
        if (!nextItem) return;

        const effectiveType = nextItem.mediaType || (nextItem.url?.includes('youtu') || nextItem.url?.endsWith('.mp4') || nextItem.url?.endsWith('.webm') ? 'VIDEO' : 'IMAGE');

        setPreviewMediaZoom({
            ...previewMediaZoom,
            url: formatMediaSrc(nextItem.url),
            rawUrl: nextItem.url,
            caption: nextItem.caption || '',
            id: nextItem.id || nextItem.url,
            mediaType: effectiveType,
            currentIndex: newIndex
        });
        setZoomCaptionText(nextItem.caption || '');
        setZoomEditingCaption(false);

        // Synchronize active card index
        if (effectiveType === 'IMAGE') {
            setActiveImageIndex(nextItem.typeIndex !== undefined ? nextItem.typeIndex : newIndex);
        } else if (effectiveType === 'VIDEO') {
            setActiveVideoIndex(nextItem.typeIndex !== undefined ? nextItem.typeIndex : newIndex);
        }
    };

    // Keyboard navigation when expanded lightbox is open (ArrowLeft, ArrowRight, Escape)
    useEffect(() => {
        if (!previewMediaZoom) return;
        const handleKeyDown = (e) => {
            if (zoomEditingCaption) return;
            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                handleNavigateExpandedMedia('prev');
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                handleNavigateExpandedMedia('next');
            } else if (e.key === 'Escape') {
                e.preventDefault();
                setPreviewMediaZoom(null);
                setZoomEditingCaption(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [previewMediaZoom, zoomEditingCaption]);


    const logUsage = async (item, type = 'APP') => {
        try {
            const id = type === 'AGENT' ? item.AIA_AGENT_ID : item.ID;
            const name = type === 'AGENT' ? item.AIA_AGENT_NAME : item.APP_NAME;
            fetch(`${API_BASE_URL}/api/usage/log`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, name })
            }).catch(e => console.error('Ping error:', e));
        } catch (err) { console.error(err) }
    }

    const fetchReviews = async (expertId) => {
        try {
            const res = await fetch(`${API_BASE_URL}/api/experts/${expertId}/reviews`)
            const data = await res.json()
            setReviewsData(data)
        } catch (err) { console.error(err) }
    }

    const openReviewModal = (expert) => {
        setReviewModal(expert)
        fetchReviews(expert._id)
    }

    const fetchJobRoles = async (categoryId) => {
        setLoading(true)
        const res = await fetch(`${API_BASE_URL}/api/categories/${categoryId}/job-roles`)
        const data = await res.json()
        setJobRoles(data)
        setLoading(false)
    }

    const handleGenerateAgent = async (role) => {
        const token = localStorage.getItem('token')
        if (!token) return alert('Please login to generate agents')

        setGeneratingAgent(role.job_role_id)
        try {
            const res = await fetch(`${API_BASE_URL}/api/ai-agents/generate-for-role`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({
                    roleId: role.job_role_id,
                    roleName: role.role_name,
                    categoryName: selectedJobCategory.MAIN_CATEGORY
                })
            })
            if (res.ok) {
                alert('AI Agent generated and linked successfully!')
                fetchJobRoles(selectedJobCategory.ID) // Refresh
            } else {
                const data = await res.json()
                alert(data.error || 'Failed to generate agent')
            }
        } catch (err) { console.error(err) }
        setGeneratingAgent(null)
    }

    const handleGenerateDraftRoles = async () => {
        if (!selectedJobCategory) return alert('Please select a category first');

        const token = localStorage.getItem('token')
        if (!token) return alert('Please login to generate roles')

        setGeneratingRoles(true)
        try {
            const res = await fetch(`${API_BASE_URL}/api/job-roles/generate-draft`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({
                    categoryId: selectedJobCategory.ID,
                    categoryName: `${selectedJobCategory.MAIN_CATEGORY} ${selectedJobCategory.SUB_CATEGORY}`
                })
            })
            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error || 'Failed to generate');
            }
            const data = await res.json()
            setDraftRoles(data)
        } catch (err) {
            console.error(err);
            alert(`Generation Error: ${err.message}`);
        }
        setGeneratingRoles(false)
    }

    const handleBulkSaveRoles = async () => {
        const token = localStorage.getItem('token')
        if (!token) return alert('Please login to save roles')

        try {
            const res = await fetch(`${API_BASE_URL}/api/job-roles/bulk-save`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({
                    categoryId: selectedJobCategory.ID,
                    roles: draftRoles
                })
            })
            if (res.ok) {
                alert('Job roles saved successfully!')
                setDraftRoles([])
                fetchJobRoles(selectedJobCategory.ID)
            }
        } catch (err) { console.error(err) }
    }

    const handleAddManualRole = async (e) => {
        e.preventDefault()
        const token = localStorage.getItem('token')
        if (!token) return alert('Please login')

        const method = editingRole ? 'PUT' : 'POST'
        const url = editingRole
            ? `${API_BASE_URL}/api/admin/job-roles/${editingRole.job_role_id}`
            : `${API_BASE_URL}/api/job-roles`

        try {
            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({
                    categoryId: selectedJobCategory.ID,
                    ...newRoleForm,
                    manual_tasks: newRoleForm.manual_tasks.split(',').map(t => t.trim()).filter(t => t)
                })
            })
            if (res.ok) {
                alert(editingRole ? 'Job Role updated' : 'Job Role added')
                setShowAddRoleModal(false)
                setEditingRole(null)
                setNewRoleForm({ role_name: '', manual_hours_per_week: 40, average_monthly_salary_inr: 30000, manual_tasks: '' })
                fetchJobRoles(selectedJobCategory.ID)
            } else {
                const data = await res.json()
                alert(data.error || 'Failed to save role')
            }
        } catch (err) { console.error(err) }
    }

    const handleDeleteRole = async (roleId) => {
        if (!window.confirm('Are you sure you want to delete this role and all its AI agent mappings?')) return
        const token = localStorage.getItem('token')
        try {
            const res = await fetch(`${API_BASE_URL}/api/admin/job-roles/${roleId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            })
            if (res.ok) {
                alert('Role deleted')
                fetchJobRoles(selectedJobCategory.ID)
            }
        } catch (err) { console.error(err) }
    }

    const startEditRole = (role) => {
        setEditingRole(role)
        setNewRoleForm({
            role_name: role.role_name,
            manual_hours_per_week: role.manual_hours_per_week,
            average_monthly_salary_inr: role.average_monthly_salary_inr,
            manual_tasks: Array.isArray(role.manual_tasks) ? role.manual_tasks.join(', ') : ''
        })
        setShowAddRoleModal(true)
    }

    const filteredAgents = Array.isArray(agents) ? agents.filter(agent => {
        const rawTerm = (searchTerm || '').trim();
        if (!rawTerm) {
            const agentCat = agent.CATEGORY || agent.BUS_CATEGORY || 'General';
            const matchesCategory = selectedCategory === 'All' || 
                agentCat.toLowerCase() === selectedCategory.toLowerCase() || 
                (agent.AIA_AGENT_TYPE && agent.AIA_AGENT_TYPE.toLowerCase() === selectedCategory.toLowerCase());
            const matchesClientFilter = (!isClient || clientFilter !== 'requested') || clientRequestedAgents.includes(Number(agent.ID || agent.AIA_AGENT_ID || agent.id));
            return matchesCategory && matchesClientFilter;
        }

        const term = rawTerm.toLowerCase();
        const cleanTerm = term.replace(/^[#@]/, '').replace(/^user\s*[:#-]?\s*/i, '').trim();

        // 1. Agent Name & Display Title matching
        const displayName = getAgentDisplayName(agent).toLowerCase();
        const nameMatch = (agent.AGENT_NAME && agent.AGENT_NAME.toLowerCase().includes(term)) ||
            (agent.AIA_AGENT_NAME && agent.AIA_AGENT_NAME.toLowerCase().includes(term)) ||
            (agent.FILENAME && agent.FILENAME.toLowerCase().includes(term)) ||
            displayName.includes(term);

        // 2. User ID matching (who uploaded the agent in AGENT_MASTER_REGISTRY)
        const rawUserId = agent.USERID !== null && agent.USERID !== undefined ? String(agent.USERID).trim() : '';
        const userIdMatch = Boolean(rawUserId && (
            rawUserId.toLowerCase().includes(term) ||
            (cleanTerm && rawUserId.toLowerCase().includes(cleanTerm)) ||
            `#${rawUserId}`.toLowerCase().includes(term) ||
            `user:${rawUserId}`.toLowerCase().includes(term) ||
            `user ${rawUserId}`.toLowerCase().includes(term) ||
            `userid:${rawUserId}`.toLowerCase().includes(term) ||
            `userid ${rawUserId}`.toLowerCase().includes(term) ||
            `user-${rawUserId}`.toLowerCase().includes(term)
        ));

        // 3. Agent Registry ID matching (e.g. #441 or 441)
        const rawAgentId = String(agent.ID || agent.AIA_AGENT_ID || agent.id || '').trim();
        const agentIdMatch = Boolean(rawAgentId && (
            rawAgentId.toLowerCase().includes(term) ||
            (cleanTerm && rawAgentId.toLowerCase().includes(cleanTerm)) ||
            `#${rawAgentId}`.toLowerCase().includes(term)
        ));

        // 4. Description, Summary, & Category matching
        const descMatch = (agent.AGENT_SUMMARY && agent.AGENT_SUMMARY.toLowerCase().includes(term)) ||
            (agent.FUNCTIONALITY_DESCRIPTION && agent.FUNCTIONALITY_DESCRIPTION.toLowerCase().includes(term)) ||
            (agent.DESC && agent.DESC.toLowerCase().includes(term)) ||
            (agent.CATEGORY && agent.CATEGORY.toLowerCase().includes(term)) ||
            (agent.BUS_CATEGORY && agent.BUS_CATEGORY.toLowerCase().includes(term));

        const matchesKeyword = nameMatch || userIdMatch || agentIdMatch || descMatch;

        const agentCat = agent.CATEGORY || agent.BUS_CATEGORY || 'General';
        const matchesCategory = selectedCategory === 'All' || 
            agentCat.toLowerCase() === selectedCategory.toLowerCase() || 
            (agent.AIA_AGENT_TYPE && agent.AIA_AGENT_TYPE.toLowerCase() === selectedCategory.toLowerCase());
        const matchesClientFilter = (!isClient || clientFilter !== 'requested') || clientRequestedAgents.includes(Number(agent.ID || agent.AIA_AGENT_ID || agent.id));
        return matchesKeyword && matchesCategory && matchesClientFilter;
    }) : []

    const filteredApps = Array.isArray(apps) ? apps.filter(app => (
        app.APP_NAME?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        app.DESCRIPTION?.toLowerCase().includes(searchTerm.toLowerCase())
    )) : []

    const filteredExperts = Array.isArray(experts) ? experts.filter(exp => (
        exp.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        exp.projects_summary?.toLowerCase().includes(searchTerm.toLowerCase())
    )) : []

    return (
        <div className="container">
            <div className="hero">
                <h1>Hub <span className="gradient-text">Marketplace</span></h1>
                <p>One-stop shop for AI Agents, Official Software, and Implementation Experts.</p>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(99, 102, 241, 0.15)', border: '1px solid rgba(99, 102, 241, 0.35)', padding: '6px 16px', borderRadius: '20px', marginTop: '12px' }}>
                    <Bot size={16} color="var(--primary)" />
                    <span style={{ fontSize: '13px', fontWeight: '700', color: '#c7d2fe' }}>
                        {agents.length > 0 ? `${agents.length} Enterprise Agents` : '435+ Enterprise Agents'}
                    </span>
                    <span style={{ color: '#6366f1' }}>•</span>
                    <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                        Active in AGENT_MASTER_REGISTRY
                    </span>
                </div>
            </div>

            {/* Enterprise Client Welcome Banner (Read-only consumer mode) */}
            {isClient && (
                <div style={{ background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15) 0%, rgba(168, 85, 247, 0.1) 100%)', border: '1px solid rgba(99, 102, 241, 0.35)', borderRadius: '16px', padding: '22px 26px', marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', boxShadow: '0 8px 30px rgba(0,0,0,0.3)' }}>
                    <div>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: '700', color: '#a5b4fc', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '6px' }}>
                            <Building2 size={14} /> Enterprise Client View
                        </div>
                        <h3 style={{ margin: 0, fontSize: '20px', fontWeight: '800', color: '#fff' }}>
                            Welcome, {auth?.user?.name || (localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user'))?.name : 'Client Partner')}
                        </h3>
                        <p style={{ margin: '5px 0 0', fontSize: '13px', color: '#cbd5e1' }}>
                            Client ID: <strong style={{ color: '#fff' }}>{clientId}</strong> • Explore autonomous agents, preview UI screenshots & working demo videos, and select solutions for your business.
                        </p>
                    </div>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <button
                            type="button"
                            onClick={() => setClientFilter('all')}
                            style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: clientFilter === 'all' ? 'var(--primary)' : 'rgba(255,255,255,0.06)', color: '#fff', fontSize: '13px', fontWeight: '600', cursor: 'pointer', transition: 'all 0.2s' }}
                        >
                            All Agents ({agents.length || 435})
                        </button>
                        <button
                            type="button"
                            onClick={() => setClientFilter('requested')}
                            style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: clientFilter === 'requested' ? '#10b981' : 'rgba(255,255,255,0.06)', color: '#fff', fontSize: '13px', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', transition: 'all 0.2s' }}
                        >
                            <CheckCircle2 size={14} /> My Requested Agents ({clientRequestedAgents.length})
                        </button>
                    </div>
                </div>
            )}

            {/* Tab Navigation */}
            <div className="tab-container" style={{ display: 'flex', gap: '12px', marginBottom: '40px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                    onClick={() => { setActiveTab('agents'); setSearchTerm(''); }}
                    className={`tab-btn ${activeTab === 'agents' ? 'active' : ''}`}
                >
                    <BrainCircuit size={18} /> AI Agents ({agents.length || 435})
                </button>
                {!isClient && (
                    <>
                        <button
                            onClick={() => { setActiveTab('experts'); setSearchTerm(''); }}
                            className={`tab-btn ${activeTab === 'experts' ? 'active' : ''}`}
                        >
                            <Users size={18} /> Experts
                        </button>
                        <button
                            onClick={() => { setActiveTab('history'); setSearchTerm(''); }}
                            className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
                        >
                            <CheckCircle size={18} /> Success History
                        </button>
                    </>
                )}
            </div>

            {/* Search Bar & Action Controls */}
            {activeTab !== 'history' && (
                <div className="glass-card" style={{ padding: '24px', marginBottom: '40px', display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, position: 'relative', minWidth: '260px', display: 'flex', alignItems: 'center' }}>
                        <Search size={18} style={{ position: 'absolute', left: '16px', pointerEvents: 'none', color: 'var(--text-muted)' }} />
                        <input
                            type="text"
                            className="glass-card"
                            style={{
                                width: '100%',
                                boxSizing: 'border-box',
                                padding: '14px 18px 14px 46px',
                                background: 'var(--bg-dark)',
                                color: 'white',
                                fontSize: '15px',
                                borderRadius: '12px',
                                border: '1px solid rgba(255, 255, 255, 0.12)',
                                outline: 'none',
                                height: '50px'
                            }}
                            placeholder={activeTab === 'agents' ? 'Search AI Agents by name, User ID (e.g. 1677), registry ID, or workflow...' : `Search ${activeTab}...`}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    {activeTab === 'agents' && (
                        <div style={{ minWidth: '180px' }}>
                            <select
                                className="glass-card"
                                style={{ width: '100%', height: '50px', padding: '0 16px', background: 'var(--bg-dark)', color: 'white', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '12px' }}
                                value={selectedCategory}
                                onChange={(e) => setSelectedCategory(e.target.value)}
                            >
                                {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                            </select>
                        </div>
                    )}

                    {activeTab === 'agents' && canAddAgents && (
                        <button
                            type="button"
                            className="btn-primary"
                            onClick={() => setShowAddAgentModal(true)}
                            style={{
                                padding: '0 22px',
                                height: '50px',
                                borderRadius: '12px',
                                fontSize: '14px',
                                fontWeight: '700',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '8px',
                                cursor: 'pointer',
                                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                boxShadow: '0 4px 15px rgba(16, 185, 129, 0.35)',
                                border: 'none',
                                whiteSpace: 'nowrap'
                            }}
                        >
                            <Plus size={18} /> Add AI Agent
                        </button>
                    )}
                </div>
            )}

            {activeTab === 'agents' && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '-20px 0 24px', padding: '0 4px', fontSize: '13px', color: '#94a3b8', flexWrap: 'wrap', gap: '8px' }}>
                    <div>
                        Showing <strong style={{ color: '#fff' }}>{filteredAgents.length}</strong> of <strong style={{ color: '#a5b4fc' }}>{agents.length || 435}</strong> total registered agents
                        {selectedCategory !== 'All' && <span> in <span style={{ color: '#38bdf8', fontWeight: '600' }}>{selectedCategory}</span></span>}
                    </div>
                    <div style={{ fontSize: '12px', color: '#10b981', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span className="live-pulse-dot" /> Live Connected to AGENT_MASTER_REGISTRY ({agents.length || 435} Rows)
                    </div>
                </div>
            )}

            {loading ? <p style={{ textAlign: 'center' }}>Loading Marketplace contents...</p> : (
                <div className="grid">
                    {activeTab === 'agents' && filteredAgents.map(agent => {
                        const agentMedia = getAgentMedia(agent, 'AGENT');
                        const aid = Number(agent.AIA_AGENT_ID || agent.id || agent.ID);
                        const isRequested = isClient && clientRequestedAgents.includes(aid);
                        const qaStatus = getAgentQAStatus(agent);
                        const isVerified = (agent.VERIFIED === 'YES' || qaStatus === 'DONE');
                        const launchUrl = getAgentLaunchUrl(agent);
                        return (
                            <div
                                key={aid}
                                className="glass-card stat-card"
                                style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    position: 'relative',
                                    overflow: 'hidden',
                                    padding: 0,
                                    borderRadius: '16px',
                                    border: '1px solid rgba(255, 255, 255, 0.1)',
                                    background: 'rgba(15, 23, 42, 0.7)'
                                }}
                            >
                                {/* Uniform Top Banner (125px) for all cards - Screenshot Preview or Branded Cyber Placeholder */}
                                <div
                                    style={{
                                        height: '125px',
                                        width: '100%',
                                        position: 'relative',
                                        overflow: 'hidden',
                                        background: agentMedia?.image_url 
                                            ? '#090d16' 
                                            : 'radial-gradient(circle at 50% 40%, rgba(59, 130, 246, 0.15) 0%, rgba(15, 23, 42, 0.95) 85%)',
                                        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        flexShrink: 0
                                    }}
                                    onClick={() => {
                                        logUsage(agent, 'AGENT');
                                        setSelectedAgentDetails(agent);
                                    }}
                                    title="Click to view full agent details and interactive preview"
                                >
                                    {agentMedia?.image_url ? (
                                        <>
                                            <img
                                                src={formatMediaSrc(agentMedia.image_url)}
                                                alt={getAgentDisplayName(agent)}
                                                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                                onError={(e) => { e.target.style.display = 'none'; }}
                                            />
                                            {/* Vignette Overlay */}
                                            <div style={{
                                                position: 'absolute',
                                                top: 0,
                                                left: 0,
                                                right: 0,
                                                bottom: 0,
                                                background: 'linear-gradient(to bottom, rgba(2, 6, 23, 0.1) 0%, rgba(2, 6, 23, 0.5) 100%)',
                                                pointerEvents: 'none'
                                            }} />
                                            <span style={{
                                                position: 'absolute',
                                                bottom: '8px',
                                                right: '8px',
                                                background: 'rgba(15, 23, 42, 0.85)',
                                                backdropFilter: 'blur(8px)',
                                                padding: '2px 8px',
                                                borderRadius: '6px',
                                                fontSize: '10px',
                                                fontWeight: '600',
                                                color: '#93c5fd',
                                                border: '1px solid rgba(59, 130, 246, 0.35)',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '4px'
                                            }}>
                                                <Maximize2 size={10} /> Preview
                                            </span>
                                        </>
                                    ) : (
                                        /* Branded Cyber Tech Placeholder Banner */
                                        <div style={{
                                            width: '100%',
                                            height: '100%',
                                            position: 'relative',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            background: 'radial-gradient(circle at 50% 40%, rgba(59, 130, 246, 0.12) 0%, rgba(15, 23, 42, 0.85) 85%)'
                                        }}>
                                            {/* Micro-dot grid background pattern */}
                                            <div style={{
                                                position: 'absolute',
                                                top: 0,
                                                left: 0,
                                                right: 0,
                                                bottom: 0,
                                                backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px)',
                                                backgroundSize: '16px 16px',
                                                opacity: 0.6,
                                                pointerEvents: 'none'
                                            }} />
                                            
                                            <div style={{
                                                width: '38px',
                                                height: '38px',
                                                borderRadius: '10px',
                                                background: 'rgba(59, 130, 246, 0.12)',
                                                border: '1px solid rgba(59, 130, 246, 0.25)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                marginBottom: '6px',
                                                boxShadow: '0 4px 12px rgba(59, 130, 246, 0.15)',
                                                zIndex: 1
                                            }}>
                                                <BrainCircuit size={20} color="#60a5fa" />
                                            </div>

                                            <span style={{
                                                fontSize: '11px',
                                                fontWeight: '600',
                                                color: '#94a3b8',
                                                letterSpacing: '0.4px',
                                                zIndex: 1
                                            }}>
                                                {agent.CATEGORY || agent.BUS_CATEGORY || 'AI Agent'} Interface
                                            </span>

                                            <span style={{
                                                position: 'absolute',
                                                bottom: '8px',
                                                right: '8px',
                                                background: 'rgba(15, 23, 42, 0.75)',
                                                backdropFilter: 'blur(6px)',
                                                padding: '2px 7px',
                                                borderRadius: '5px',
                                                fontSize: '9px',
                                                fontWeight: '600',
                                                color: '#64748b',
                                                border: '1px solid rgba(255, 255, 255, 0.08)'
                                            }}>
                                                No Preview
                                            </span>
                                        </div>
                                    )}

                                    {/* Video Demo Badge if available */}
                                    {agentMedia?.videos && agentMedia.videos.length > 0 && (
                                        <span style={{
                                            position: 'absolute',
                                            top: '8px',
                                            right: '8px',
                                            background: 'rgba(167, 139, 250, 0.22)',
                                            backdropFilter: 'blur(8px)',
                                            padding: '2px 7px',
                                            borderRadius: '6px',
                                            fontSize: '10px',
                                            fontWeight: '700',
                                            color: '#c4b5fd',
                                            border: '1px solid rgba(167, 139, 250, 0.4)',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '3px',
                                            zIndex: 2
                                        }}>
                                            <Play size={10} color="#c4b5fd" fill="#c4b5fd" /> {agentMedia.videos.length} {agentMedia.videos.length === 1 ? 'Video' : 'Videos'}
                                        </span>
                                    )}
                                </div>

                                {/* Card Body with Consistent Padding and Aligned Elements */}
                                <div style={{
                                    padding: '18px 20px 20px 20px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    flex: 1
                                }}>
                                    {/* Badges and Quick Media Action Row */}
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px', gap: '8px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                            {/* Category Badge */}
                                            <span style={{
                                                fontSize: '11px',
                                                fontWeight: '700',
                                                padding: '2px 8px',
                                                borderRadius: '12px',
                                                background: 'rgba(99, 102, 241, 0.15)',
                                                color: '#a5b4fc',
                                                border: '1px solid rgba(99, 102, 241, 0.35)',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '4px'
                                            }}>
                                                <Folder size={11} /> {agent.CATEGORY || agent.BUS_CATEGORY || 'Startups'}
                                            </span>

                                            {/* QA Status Badge from QA_STATUS column */}
                                            <span style={{
                                                fontSize: '10px',
                                                fontWeight: '700',
                                                padding: '2px 7px',
                                                borderRadius: '10px',
                                                background: (qaStatus === 'DONE' || agent.QA_STATUS === 1) ? 'rgba(16, 185, 129, 0.18)' : 'rgba(245, 158, 11, 0.18)',
                                                color: (qaStatus === 'DONE' || agent.QA_STATUS === 1) ? '#34d399' : '#fbbf24',
                                                border: (qaStatus === 'DONE' || agent.QA_STATUS === 1) ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid rgba(245, 158, 11, 0.35)',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '3px'
                                            }}>
                                                {(qaStatus === 'DONE' || agent.QA_STATUS === 1) ? '✓ QA: PASSED' : '⏳ QA: PENDING'}
                                            </span>

                                            {/* Backend Status Badge */}
                                            <span style={{
                                                fontSize: '10px',
                                                fontWeight: '600',
                                                padding: '2px 7px',
                                                borderRadius: '10px',
                                                background: agent.HAS_BACKEND === 1 ? 'rgba(56, 189, 248, 0.12)' : 'rgba(148, 163, 184, 0.12)',
                                                color: agent.HAS_BACKEND === 1 ? '#38bdf8' : '#94a3b8',
                                                border: agent.HAS_BACKEND === 1 ? '1px solid rgba(56, 189, 248, 0.3)' : '1px solid rgba(148, 163, 184, 0.25)',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '3px'
                                            }}>
                                                {agent.HAS_BACKEND === 1 ? '⚡ Full-Stack' : '💻 Frontend'}
                                            </span>
                                        </div>

                                        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                            {isRequested && (
                                                <span style={{ fontSize: '11px', background: 'rgba(16, 185, 129, 0.18)', border: '1px solid rgba(16, 185, 129, 0.4)', color: '#6ee7b7', padding: '3px 8px', borderRadius: '12px', fontWeight: '700', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                                    <CheckCircle2 size={12} /> Applicable
                                                </span>
                                            )}
                                            {canAddOrChangeImage && (
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setMediaModal({ agent, type: 'IMAGE', targetType: 'AGENT' });
                                                    }}
                                                    title={agentMedia?.image_url ? 'Change Image for this agent' : 'Add Image for this agent'}
                                                    style={{
                                                        background: 'rgba(59, 130, 246, 0.15)',
                                                        border: '1px solid rgba(59, 130, 246, 0.35)',
                                                        color: '#93c5fd',
                                                        padding: '4px 8px',
                                                        borderRadius: '6px',
                                                        fontSize: '11px',
                                                        fontWeight: '600',
                                                        cursor: 'pointer',
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '4px',
                                                        transition: 'all 0.2s',
                                                        whiteSpace: 'nowrap'
                                                    }}
                                                >
                                                    <UploadCloud size={12} /> {agentMedia?.image_url ? 'Change' : 'Add Image'}
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Agent Name */}
                                    <h3 style={{ margin: '0 0 4px 0', fontSize: '18px', fontWeight: '700', color: '#fff', lineHeight: '1.3' }}>
                                        {getAgentDisplayName(agent)}
                                    </h3>

                                    {/* Filename */}
                                    {agent.FILENAME && (
                                        <div style={{
                                            fontSize: '11px',
                                            color: '#94a3b8',
                                            fontFamily: 'monospace',
                                            marginBottom: '10px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '4px',
                                            whiteSpace: 'nowrap',
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis'
                                        }}>
                                            <FileCode size={12} color="#818cf8" /> {agent.FILENAME}
                                        </div>
                                    )}

                                    {/* Description clamped to 2 lines so heights align across all cards */}
                                    <p style={{
                                        color: 'var(--text-muted)',
                                        fontSize: '13px',
                                        marginBottom: '14px',
                                        flex: 1,
                                        lineHeight: '1.5',
                                        minHeight: '38px',
                                        display: '-webkit-box',
                                        WebkitLineClamp: 2,
                                        WebkitBoxOrient: 'vertical',
                                        overflow: 'hidden'
                                    }}>
                                        {agent.AGENT_SUMMARY || agent.FUNCTIONALITY_DESCRIPTION || agent.DESC || `Pre-configured ${agent.CATEGORY || 'Startups'} agent ready for enterprise workflow execution.`}
                                    </p>

                                    {/* Footer Metadata Row */}
                                    <div style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        paddingTop: '10px',
                                        borderTop: '1px solid rgba(255, 255, 255, 0.06)',
                                        marginBottom: '12px',
                                        fontSize: '11px',
                                        color: '#64748b'
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                            <span>ID: #{aid}</span>
                                            {agent.USERID != null && String(agent.USERID).trim() !== '' && Number(agent.USERID) > 0 ? (
                                                <span style={{ color: '#93c5fd', fontWeight: '700', background: 'rgba(59, 130, 246, 0.12)', padding: '1px 6px', borderRadius: '4px', border: '1px solid rgba(59, 130, 246, 0.25)' }}>
                                                    User: #{agent.USERID}
                                                </span>
                                            ) : null}
                                            <span>• Size: {parseFloat(agent.FILE_SIZE_KB || 0).toFixed(1)} KB</span>
                                        </div>
                                        <span>{agent.IS_PUBLIC === 1 ? '🌐 Public' : '🔒 Private'}</span>
                                    </div>

                                    {/* Action Buttons Row */}
                                    <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', width: '100%', justifyContent: 'flex-end' }}>
                                            {launchUrl && (
                                                <a
                                                    href={launchUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="glass-card"
                                                    style={{
                                                        textDecoration: 'none',
                                                        padding: '8px 12px',
                                                        fontSize: '12px',
                                                        fontWeight: '700',
                                                        borderRadius: '8px',
                                                        background: 'rgba(99, 102, 241, 0.15)',
                                                        border: '1px solid rgba(99, 102, 241, 0.35)',
                                                        color: '#a5b4fc',
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '5px',
                                                        cursor: 'pointer'
                                                    }}
                                                    title="Open live agent application in new tab"
                                                >
                                                    <ExternalLink size={13} /> Launch App
                                                </a>
                                            )}
                                            {isClient && (
                                                <button
                                                    type="button"
                                                    disabled={requestingAgentId === aid}
                                                    onClick={() => handleRequestAgent(agent)}
                                                    style={{
                                                        padding: '8px 12px',
                                                        fontSize: '12px',
                                                        fontWeight: '700',
                                                        borderRadius: '8px',
                                                        background: isRequested ? 'rgba(16, 185, 129, 0.2)' : 'linear-gradient(135deg, #6366f1, #4f46e5)',
                                                        color: isRequested ? '#34d399' : '#fff',
                                                        border: isRequested ? '1px solid rgba(16, 185, 129, 0.4)' : 'none',
                                                        cursor: 'pointer',
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '5px'
                                                    }}
                                                >
                                                    {isRequested ? <><CheckCircle2 size={13} /> Selected</> : <><Sparkles size={13} /> Applicable</>}
                                                </button>
                                            )}
                                            <button
                                                className="btn-primary"
                                                style={{ padding: '8px 16px', fontSize: '13px', cursor: 'pointer' }}
                                                onClick={() => {
                                                    logUsage(agent, 'AGENT');
                                                    setSelectedAgentDetails(agent);
                                                }}
                                            >
                                                Details
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}

                    {activeTab === 'experts' && filteredExperts.map(exp => (
                        <div key={exp._id} className="glass-card stat-card" style={{ borderTop: '4px solid var(--primary)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '15px' }}>
                                <div style={{ width: '50px', height: '50px', borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Users color="white" />
                                </div>
                                <div>
                                    <h3 style={{ margin: 0 }}>{exp.name}</h3>
                                    <div style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 'bold' }}>CERTIFIED EXPERT</div>
                                </div>
                            </div>

                            {/* Certifications Display */}
                            {exp.certifications?.length > 0 && (
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginBottom: '15px' }}>
                                    {exp.certifications.map((c, i) => (
                                        <div key={i} style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', fontSize: '10px', padding: '4px 8px', borderRadius: '20px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <Award size={10} /> {c.name}
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '15px' }}>
                                <div className="glass-card" style={{ padding: '10px', textAlign: 'center' }}>
                                    <div style={{ fontSize: '18px', fontWeight: 'bold' }}>{exp.implementation_count}</div>
                                    <div style={{ fontSize: '10px', opacity: 0.6 }}>IMPLEMENTATIONS</div>
                                </div>
                                <div className="glass-card" style={{ padding: '10px', textAlign: 'center' }}>
                                    <div style={{ fontSize: '14px', fontWeight: 'bold' }}>{exp.avg_time}</div>
                                    <div style={{ fontSize: '10px', opacity: 0.6 }}>AVG. DELIVERY</div>
                                </div>
                            </div>

                            <div style={{ marginBottom: '15px' }}>
                                <div className="stat-label" style={{ marginBottom: '8px', fontSize: '11px' }}>Portfolio Summary</div>
                                <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: 0 }}>{exp.projects_summary}</p>
                            </div>

                            {/* Portfolio Projects Display */}
                            {exp.portfolio_projects?.length > 0 && (
                                <div style={{ marginBottom: '20px' }}>
                                    <div className="stat-label" style={{ marginBottom: '8px', fontSize: '11px' }}>Recent Experience</div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                        {exp.portfolio_projects.slice(0, 2).map((p, i) => (
                                            <div key={i} style={{ fontSize: '12px', padding: '8px', background: 'rgba(255,255,255,0.02)', borderRadius: '6px', borderLeft: '2px solid var(--primary)' }}>
                                                <div style={{ fontWeight: 'bold', color: 'var(--text-main)' }}>{p.name}</div>
                                                <div style={{ opacity: 0.6, fontSize: '11px' }}>{p.description?.substring(0, 50)}...</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Reviews Display */}
                            {exp.reviewCount > 0 && (
                                <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px', padding: '10px', background: 'rgba(245, 158, 11, 0.1)', borderRadius: '8px' }}>
                                    <Star color="#f59e0b" fill="#f59e0b" size={16} />
                                    <span style={{ fontWeight: 'bold', color: '#f59e0b' }}>{exp.ratingTotal ? exp.ratingTotal.toFixed(1) : 0}</span>
                                    <span style={{ fontSize: '12px', opacity: 0.7 }}>({exp.reviewCount} Reviews)</span>
                                    <button className="nav-link" onClick={() => openReviewModal(exp)} style={{ marginLeft: 'auto', fontSize: '11px', padding: '4px 8px' }}>View</button>
                                </div>
                            )}

                            <div style={{ marginTop: 'auto', padding: '12px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: 'var(--primary)' }}>
                                    <DollarSign size={14} /><span style={{ fontSize: '14px', fontWeight: 'bold' }}>{exp.billing_info}/hr</span>
                                </div>
                                <button className="btn-primary" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => setHiringModal({ expert: exp, type: 'AGENT' })}>Hire for Implementation</button>
                            </div>
                        </div>
                    ))}

                    {activeTab === 'history' && history.map(item => (
                        <div key={item._id} className="glass-card stat-card" style={{ padding: '24px', display: 'flex', gap: '20px', alignItems: 'center' }}>
                            <div style={{ width: '50px', height: '50px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <CheckCircle color="#10b981" />
                            </div>
                            <div style={{ flex: 1 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                    <div>
                                        <h3 style={{ margin: 0 }}>{item.targetName}</h3>
                                        <p style={{ margin: '4px 0', fontSize: '12px', color: 'var(--text-muted)' }}>
                                            Implemented by <strong style={{ color: 'var(--primary)' }}>{item.expertName}</strong>
                                        </p>
                                    </div>
                                    <div className="stat-label" style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', fontSize: '10px', padding: '4px 8px', borderRadius: '4px' }}>COMPLETED</div>
                                </div>
                                <div style={{ marginTop: '10px', fontSize: '11px', opacity: 0.6 }}>Finished on {new Date(item.updatedAt).toLocaleDateString()}</div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {!loading && ((activeTab === 'agents' && filteredAgents.length === 0) ||
                (activeTab === 'experts' && filteredExperts.length === 0) ||
                (activeTab === 'history' && history.length === 0)) && (
                    <div style={{ textAlign: 'center', padding: '60px' }}>
                        <Package size={64} style={{ opacity: 0.1, margin: '0 auto 20px' }} />
                        <p style={{ color: 'var(--text-muted)' }}>No matches found in {activeTab}.</p>
                    </div>
                )}

            {/* Hiring Modal */}
            {/* Add Role Modal */}
            {showAddRoleModal && (
                <div className="modal-overlay" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
                    <div className="glass-card" style={{ width: '100%', maxWidth: '500px', padding: '40px', border: '1px solid var(--primary)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' }}>
                            <h2 style={{ margin: 0 }}>{editingRole ? 'Edit' : 'Add New'} <span className="gradient-text">Job Role</span></h2>
                            <button onClick={() => { setShowAddRoleModal(false); setEditingRole(null); }} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', fontSize: '20px' }}>×</button>
                        </div>
                        <form onSubmit={handleAddManualRole}>
                            <div style={{ marginBottom: '20px' }}>
                                <label className="stat-label">Role Name</label>
                                <input
                                    className="glass-card"
                                    style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white', border: '1px solid rgba(255,255,255,0.1)', marginTop: '8px' }}
                                    required
                                    value={newRoleForm.role_name}
                                    onChange={e => setNewRoleForm({ ...newRoleForm, role_name: e.target.value })}
                                    placeholder="e.g. Senior Content Writer"
                                />
                            </div>
                            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '30px' }}>
                                <div>
                                    <label className="stat-label">Manual Hrs/Week</label>
                                    <input
                                        type="number"
                                        className="glass-card"
                                        style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white', border: '1px solid rgba(255,255,255,0.1)', marginTop: '8px' }}
                                        required
                                        value={newRoleForm.manual_hours_per_week}
                                        onChange={e => setNewRoleForm({ ...newRoleForm, manual_hours_per_week: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="stat-label">Avg. Salary (INR)</label>
                                    <input
                                        type="number"
                                        className="glass-card"
                                        style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white', border: '1px solid rgba(255,255,255,0.1)', marginTop: '8px' }}
                                        required
                                        value={newRoleForm.average_monthly_salary_inr}
                                        onChange={e => setNewRoleForm({ ...newRoleForm, average_monthly_salary_inr: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div style={{ marginBottom: '30px' }}>
                                <label className="stat-label">Manual Tasks</label>
                                <textarea
                                    className="glass-card"
                                    style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white', border: '1px solid rgba(255,255,255,0.1)', marginTop: '8px', height: '80px' }}
                                    required
                                    value={newRoleForm.manual_tasks}
                                    onChange={e => setNewRoleForm({ ...newRoleForm, manual_tasks: e.target.value })}
                                    placeholder="e.g. Data entry, Email sorting, Report generation (comma separated)"
                                />
                            </div>
                            <div style={{ display: 'flex', gap: '15px' }}>
                                <button type="submit" className="btn-primary" style={{ flex: 1 }}>{editingRole ? 'Update Role' : 'Save Role'}</button>
                                <button type="button" className="nav-link" style={{ flex: 1 }} onClick={() => { setShowAddRoleModal(false); setEditingRole(null); }}>Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {hiringModal && (
                <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
                    <div className="glass-card" style={{ maxWidth: '500px', width: '100%', padding: '40px', position: 'relative' }}>
                        <button onClick={() => setHiringModal(null)} style={{ position: 'absolute', right: '20px', top: '20px', background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>
                            <Package size={24} style={{ transform: 'rotate(45deg)' }} />
                        </button>
                        <h2>Hire {hiringModal.expert.name}</h2>
                        <p style={{ color: 'var(--text-muted)', marginBottom: '30px' }}>Select which {hiringModal.type === 'AGENT' ? 'AI Agent' : 'Application'} you want implemented.</p>
                        <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                            <button className={hiringModal.type === 'AGENT' ? 'btn-primary' : 'nav-link'} onClick={() => setHiringModal({ ...hiringModal, type: 'AGENT' })} style={{ flex: 1, padding: '10px' }}>Agent</button>
                            <button className={hiringModal.type === 'APP' ? 'btn-primary' : 'nav-link'} onClick={() => setHiringModal({ ...hiringModal, type: 'APP' })} style={{ flex: 1, padding: '10px' }}>App</button>
                        </div>
                        <form onSubmit={handleHireExpert}>
                            <div style={{ marginBottom: '30px' }}>
                                <label className="stat-label">Select Target Solution</label>
                                <select
                                    className="glass-card"
                                    style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white', marginTop: '8px' }}
                                    value={hireForm.targetId}
                                    onChange={e => setHireForm({ ...hireForm, targetId: e.target.value })}
                                    required
                                >
                                    <option value="">-- Choose Solution --</option>
                                    <option value="CUSTOM">-- Custom / New Solution Development --</option>
                                    {(hiringModal.type === 'AGENT' ? agents : apps).map(item => (
                                        <option key={item.AIA_AGENT_ID || item.ID} value={item.AIA_AGENT_ID || item.ID}>{item.AIA_AGENT_NAME || item.APP_NAME}</option>
                                    ))}
                                </select>
                            </div>

                            {hireForm.targetId === 'CUSTOM' && (
                                <div style={{ marginBottom: '30px' }}>
                                    <label className="stat-label">Describe your requirement</label>
                                    <textarea
                                        className="glass-card"
                                        style={{ width: '100%', height: '100px', padding: '12px', background: 'var(--bg-dark)', color: 'white', marginTop: '8px' }}
                                        placeholder="Explain the new feature or custom app you want built..."
                                        onChange={e => setHireForm({ ...hireForm, customName: e.target.value })}
                                        required
                                    />
                                </div>
                            )}
                            <button className="btn-primary" style={{ width: '100%' }}>Confirm & Send Request</button>
                        </form>
                    </div>
                </div>
            )}

            {reviewModal && (
                <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
                    <div className="glass-card" style={{ maxWidth: '500px', width: '100%', padding: '40px', position: 'relative', maxHeight: '80vh', overflowY: 'auto' }}>
                        <button onClick={() => setReviewModal(null)} style={{ position: 'absolute', right: '20px', top: '20px', background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>
                            <Package size={24} style={{ transform: 'rotate(45deg)' }} />
                        </button>
                        <h2>Reviews for {reviewModal.name}</h2>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '30px' }}>
                            <Star color="#f59e0b" fill="#f59e0b" size={24} />
                            <span style={{ fontSize: '24px', fontWeight: 'bold' }}>{reviewModal.ratingTotal ? reviewModal.ratingTotal.toFixed(1) : 0}</span>
                            <span style={{ color: 'var(--text-muted)' }}>out of 5 ({reviewModal.reviewCount} total reviews)</span>
                        </div>

                        {reviewsData.length === 0 ? <p style={{ color: 'var(--text-muted)', textAlign: 'center' }}>Loading reviews...</p> : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                                {reviewsData.map(r => (
                                    <div key={r._id} className="glass-card" style={{ padding: '20px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                                            <div style={{ fontWeight: 'bold' }}>{r.userName}</div>
                                            <div style={{ display: 'flex', gap: '2px' }}>
                                                {[...Array(5)].map((_, i) => (
                                                    <Star key={i} size={14} color={i < r.rating ? "#f59e0b" : "rgba(255,255,255,0.2)"} fill={i < r.rating ? "#f59e0b" : "none"} />
                                                ))}
                                            </div>
                                        </div>
                                        <div style={{ fontSize: '12px', color: 'var(--primary)', marginBottom: '10px' }}>Project: {r.targetName}</div>
                                        <p style={{ margin: 0, fontSize: '14px', lineHeight: '1.5' }}>"{r.comment}"</p>
                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '10px', textAlign: 'right' }}>
                                            {new Date(r.createdAt).toLocaleDateString()}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Agent Details Modal */}
            {selectedAgentDetails && (
                <div
                    className="modal-overlay"
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(5, 5, 15, 0.88)',
                        backdropFilter: 'blur(10px)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 1000,
                        padding: '20px'
                    }}
                    onClick={() => setSelectedAgentDetails(null)}
                >
                    <div
                        className="glass-card"
                        style={{
                            maxWidth: '1380px',
                            width: '95vw',
                            maxHeight: '90vh',
                            overflowY: 'auto',
                            padding: '36px 40px',
                            position: 'relative',
                            border: '1px solid rgba(255, 255, 255, 0.08)',
                            boxShadow: '0 30px 80px rgba(0, 0, 0, 0.95), 0 0 1px 1px rgba(255, 255, 255, 0.05)',
                            background: 'linear-gradient(175deg, #0e1726 0%, #0a0f1d 40%, #050811 100%)'
                        }}
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Close Button */}
                        <button
                            onClick={() => setSelectedAgentDetails(null)}
                            style={{
                                position: 'absolute',
                                right: '22px',
                                top: '22px',
                                background: 'rgba(255, 255, 255, 0.08)',
                                border: '1px solid rgba(255, 255, 255, 0.15)',
                                color: 'white',
                                borderRadius: '50%',
                                width: '38px',
                                height: '38px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                transition: 'background 0.2s'
                            }}
                            onMouseEnter={e => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.3)'}
                            onMouseLeave={e => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'}
                        >
                            <X size={20} />
                        </button>

                        {/* Modal Header */}
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '18px', marginBottom: '20px', paddingRight: '40px' }}>
                            <div style={{
                                width: '58px',
                                height: '58px',
                                borderRadius: '16px',
                                background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.8) 0%, rgba(15, 23, 42, 0.9) 100%)',
                                border: '1px solid rgba(99, 102, 241, 0.35)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0
                            }}>
                                <Bot size={32} color="var(--primary)" />
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '8px' }}>
                                    {/* Category Badge */}
                                    <span style={{
                                        fontSize: '11px',
                                        fontWeight: '700',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.5px',
                                        background: 'rgba(139, 92, 246, 0.2)',
                                        color: 'var(--primary)',
                                        padding: '4px 10px',
                                        borderRadius: '20px',
                                        border: '1px solid rgba(139, 92, 246, 0.4)',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '5px'
                                    }}>
                                        <Folder size={12} /> {selectedAgentDetails.CATEGORY || selectedAgentDetails.BUS_CATEGORY || 'General'}
                                    </span>

                                    {/* Registry ID Badge */}
                                    <span style={{
                                        fontSize: '11px',
                                        color: '#cbd5e1',
                                        background: 'rgba(255, 255, 255, 0.08)',
                                        border: '1px solid rgba(255, 255, 255, 0.12)',
                                        padding: '4px 10px',
                                        borderRadius: '20px',
                                        fontWeight: '600'
                                    }}>
                                        Registry ID: #{selectedAgentDetails.ID || selectedAgentDetails.AIA_AGENT_ID}
                                    </span>

                                    {/* QA Status (QA_STATUS column) & Verification Badge */}
                                    <span style={{
                                        fontSize: '11px',
                                        color: getAgentQAStatus(selectedAgentDetails) === 'DONE' ? '#34d399' : '#fbbf24',
                                        background: getAgentQAStatus(selectedAgentDetails) === 'DONE' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                                        border: getAgentQAStatus(selectedAgentDetails) === 'DONE' ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid rgba(245, 158, 11, 0.35)',
                                        padding: '4px 10px',
                                        borderRadius: '20px',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '5px',
                                        fontWeight: '700'
                                    }}>
                                        {getAgentQAStatus(selectedAgentDetails) === 'DONE' ? (
                                            <>
                                                <CheckCircle2 size={13} /> QA_STATUS: 1 (PASSED)
                                            </>
                                        ) : (
                                            <>
                                                <ShieldCheck size={13} /> QA_STATUS: 0 (PENDING)
                                            </>
                                        )}
                                    </span>


                                    {/* Public / Private Badge */}
                                    <span style={{
                                        fontSize: '11px',
                                        color: Number(selectedAgentDetails.IS_PUBLIC) === 1 ? '#a78bfa' : '#94a3b8',
                                        background: Number(selectedAgentDetails.IS_PUBLIC) === 1 ? 'rgba(139, 92, 246, 0.12)' : 'rgba(255,255,255,0.06)',
                                        border: Number(selectedAgentDetails.IS_PUBLIC) === 1 ? '1px solid rgba(139, 92, 246, 0.3)' : '1px solid rgba(255,255,255,0.1)',
                                        padding: '4px 10px',
                                        borderRadius: '20px',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '5px'
                                    }}>
                                        {Number(selectedAgentDetails.IS_PUBLIC) === 1 ? <><Globe size={12} /> Public Access</> : <><Lock size={12} /> Private</>}
                                    </span>
                                </div>

                                <h2 style={{ margin: 0, fontSize: '26px', fontWeight: '800', color: '#fff' }}>
                                    {getAgentDisplayName(selectedAgentDetails)}
                                </h2>

                                {selectedAgentDetails.FILENAME && (
                                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#94a3b8', fontFamily: 'monospace', background: 'rgba(0,0,0,0.3)', padding: '3px 8px', borderRadius: '6px', marginTop: '6px', border: '1px solid rgba(255,255,255,0.06)' }}>
                                        <FileCode size={13} color="#60a5fa" />
                                        <span>{selectedAgentDetails.FILENAME}</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Live Application Launcher Banner */}
                        {getAgentLaunchUrl(selectedAgentDetails) && (
                            <div style={{
                                background: 'rgba(15, 23, 42, 0.75)',
                                border: '1px solid rgba(255, 255, 255, 0.08)',
                                borderRadius: '14px',
                                padding: '16px 20px',
                                marginBottom: '24px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                flexWrap: 'wrap',
                                gap: '14px',
                                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)'
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: '240px', flex: '1 1 300px' }}>
                                    <div style={{
                                        width: '44px',
                                        height: '44px',
                                        borderRadius: '12px',
                                        background: 'rgba(99, 102, 241, 0.25)',
                                        border: '1px solid #818cf8',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        flexShrink: 0
                                    }}>
                                        <Globe size={22} color="#a5b4fc" />
                                    </div>
                                    <div style={{ overflow: 'hidden' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            <span style={{ fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: '#10b981', letterSpacing: '0.5px' }}>
                                                ● Live Hosted Application
                                            </span>
                                            <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                                                • {selectedAgentDetails.CATEGORY || 'Web App'}
                                            </span>
                                        </div>
                                        <div style={{
                                            fontSize: '13px',
                                            color: '#e2e8f0',
                                            fontFamily: 'monospace',
                                            whiteSpace: 'nowrap',
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            maxWidth: '460px'
                                        }}>
                                            {getAgentLaunchUrl(selectedAgentDetails)}
                                        </div>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <a
                                        href={getAgentLaunchUrl(selectedAgentDetails)}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="btn-primary"
                                        style={{
                                            padding: '10px 20px',
                                            fontSize: '13px',
                                            fontWeight: '700',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '8px',
                                            textDecoration: 'none',
                                            borderRadius: '10px',
                                            boxShadow: '0 4px 15px rgba(99, 102, 241, 0.4)'
                                        }}
                                    >
                                        <ExternalLink size={15} /> Launch Live Agent App
                                    </a>
                                </div>
                            </div>
                        )}

                        {/* AGENT_MASTER_REGISTRY Technical Specifications Panel */}
                        <div style={{ marginBottom: '26px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                                <Database size={16} color="var(--primary)" />
                                <h3 style={{ fontSize: '15px', color: '#fff', margin: 0, fontWeight: '700' }}>
                                    Agent Master Registry Specifications
                                </h3>
                                <span style={{ fontSize: '11px', color: '#94a3b8', background: 'rgba(255,255,255,0.06)', padding: '2px 8px', borderRadius: '10px' }}>
                                    AGENT_MASTER_REGISTRY
                                </span>
                            </div>

                            <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                                <div className="glass-card" style={{ padding: '14px', background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(255, 255, 255, 0.07)' }}>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                        <Folder size={12} color="#a78bfa" /> Category
                                    </div>
                                    <div style={{ fontSize: '16px', fontWeight: '700', color: '#e2e8f0' }}>
                                        {selectedAgentDetails.CATEGORY || selectedAgentDetails.BUS_CATEGORY || 'General'}
                                    </div>
                                </div>

                                <div className="glass-card" style={{ padding: '14px', background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(255, 255, 255, 0.07)' }}>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                        <Globe size={12} color="#34d399" /> Public Accessibility
                                    </div>
                                    <div style={{ fontSize: '15px', fontWeight: '700', color: Number(selectedAgentDetails.IS_PUBLIC) === 1 ? '#34d399' : '#fbbf24' }}>
                                        {Number(selectedAgentDetails.IS_PUBLIC) === 1 ? 'Publicly Hosted' : 'Private / Tenant Only'}
                                    </div>
                                </div>

                                {/* User ID (only visible if USERID is present and valid in AGENT_MASTER_REGISTRY) */}
                                {selectedAgentDetails.USERID != null && String(selectedAgentDetails.USERID).trim() !== '' && Number(selectedAgentDetails.USERID) > 0 ? (
                                    <div className="glass-card" style={{ padding: '14px', background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(255, 255, 255, 0.07)' }}>
                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                            <Users size={12} color="#38bdf8" /> User ID
                                        </div>
                                        <div style={{ fontSize: '15px', fontWeight: '700', color: '#e2e8f0' }}>
                                            #{selectedAgentDetails.USERID}
                                        </div>
                                    </div>
                                ) : null}

                                <div className="glass-card" style={{ padding: '14px', background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(255, 255, 255, 0.07)' }}>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                        <RefreshCw size={12} color="#a78bfa" /> Last Updated
                                    </div>
                                    <div style={{ fontSize: '13px', fontWeight: '600', color: '#cbd5e1' }}>
                                        {formatDateDtm(selectedAgentDetails.UPDATE_DTM)}
                                    </div>
                                </div>

                                <div className="glass-card" style={{ padding: '14px', background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(255, 255, 255, 0.07)' }}>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                        <DollarSign size={12} color="#34d399" /> Monthly Cost
                                    </div>
                                    <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--primary)' }}>
                                        ${selectedAgentDetails.TYPICAL_COST_PER_MONTH_USD || 0}<span style={{ fontSize: '11px', fontWeight: '400', color: 'var(--text-muted)' }}>/mo</span>
                                    </div>
                                </div>

                                <div className="glass-card" style={{ padding: '14px', background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(255, 255, 255, 0.07)' }}>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                        <ShieldCheck size={12} color="#38bdf8" /> QA Status (QA_STATUS)
                                    </div>
                                    <div style={{ fontSize: '14px', fontWeight: '700', color: getAgentQAStatus(selectedAgentDetails) === 'DONE' ? '#34d399' : '#fbbf24' }}>
                                        {getAgentQAStatus(selectedAgentDetails) === 'DONE' ? '1 (QA Passed / Done)' : '0 (QA Pending)'}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Section: Quality Analysis (QA) Status & Admin/User Toggle */}
                        <div style={{ marginBottom: '28px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                                <h3 style={{ fontSize: '15px', color: '#fff', margin: 0, fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <ShieldCheck size={17} color={getAgentQAStatus(selectedAgentDetails) === 'DONE' ? '#10b981' : '#f59e0b'} />
                                    Quality Analysis (QA) Status
                                </h3>
                                <span style={{ fontSize: '11px', color: '#94a3b8', background: 'rgba(255,255,255,0.06)', padding: '2px 8px', borderRadius: '10px' }}>
                                    AGENT_MASTER_REGISTRY.QA_STATUS
                                </span>
                            </div>

                            <div style={{
                                background: getAgentQAStatus(selectedAgentDetails) === 'DONE'
                                    ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(5, 150, 105, 0.03) 100%)'
                                    : 'linear-gradient(135deg, rgba(245, 158, 11, 0.1) 0%, rgba(217, 119, 6, 0.03) 100%)',
                                border: getAgentQAStatus(selectedAgentDetails) === 'DONE'
                                    ? '1px solid rgba(16, 185, 129, 0.3)'
                                    : '1px solid rgba(245, 158, 11, 0.3)',
                                borderRadius: '14px',
                                padding: '16px 20px',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: '16px',
                                boxShadow: getAgentQAStatus(selectedAgentDetails) === 'DONE'
                                    ? '0 4px 20px rgba(16, 185, 129, 0.06)'
                                    : '0 4px 20px rgba(245, 158, 11, 0.06)',
                                backdropFilter: 'blur(8px)'
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: '1 1 360px', minWidth: 0 }}>
                                    <div style={{
                                        width: '44px',
                                        height: '44px',
                                        borderRadius: '12px',
                                        background: getAgentQAStatus(selectedAgentDetails) === 'DONE' ? 'rgba(16, 185, 129, 0.18)' : 'rgba(245, 158, 11, 0.18)',
                                        border: getAgentQAStatus(selectedAgentDetails) === 'DONE' ? '1px solid rgba(16, 185, 129, 0.45)' : '1px solid rgba(245, 158, 11, 0.45)',
                                        boxShadow: getAgentQAStatus(selectedAgentDetails) === 'DONE' ? '0 0 16px rgba(16, 185, 129, 0.18)' : '0 0 16px rgba(245, 158, 11, 0.18)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        flexShrink: 0
                                    }}>
                                        {getAgentQAStatus(selectedAgentDetails) === 'DONE' ? (
                                            <CheckCircle2 size={22} color="#10b981" />
                                        ) : (
                                            <ShieldCheck size={22} color="#f59e0b" />
                                        )}
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                            <span style={{ fontSize: '15px', fontWeight: '700', color: '#f8fafc' }}>
                                                Quality Analysis Status
                                            </span>
                                            <span style={{
                                                fontSize: '11px',
                                                fontWeight: '800',
                                                letterSpacing: '0.03em',
                                                padding: '3px 10px',
                                                borderRadius: '20px',
                                                background: getAgentQAStatus(selectedAgentDetails) === 'DONE' ? 'rgba(16, 185, 129, 0.22)' : 'rgba(245, 158, 11, 0.22)',
                                                color: getAgentQAStatus(selectedAgentDetails) === 'DONE' ? '#34d399' : '#fbbf24',
                                                border: getAgentQAStatus(selectedAgentDetails) === 'DONE' ? '1px solid rgba(16, 185, 129, 0.5)' : '1px solid rgba(245, 158, 11, 0.5)',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '5px'
                                            }}>
                                                {getAgentQAStatus(selectedAgentDetails) === 'DONE' ? '✓ QA_STATUS: 1 (PASSED / DONE)' : '⏳ QA_STATUS: 0 (PENDING / NOT DONE)'}
                                            </span>
                                        </div>
                                        <div style={{ fontSize: '12.5px', color: '#94a3b8', lineHeight: '1.45' }}>
                                            {getAgentQAStatus(selectedAgentDetails) === 'DONE'
                                                ? 'Agent QA is verified (QA_STATUS = 1) in AGENT_MASTER_REGISTRY and certified for production.'
                                                : 'Agent QA is pending (QA_STATUS = 0) in AGENT_MASTER_REGISTRY. Testing or review required.'}
                                        </div>
                                    </div>
                                </div>

                                {/* Admin & User QA Toggle Switch */}
                                {(isAdmin || isUser) ? (
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '14px',
                                        background: 'rgba(15, 23, 42, 0.7)',
                                        padding: '10px 16px',
                                        borderRadius: '12px',
                                        border: '1px solid rgba(255, 255, 255, 0.08)',
                                        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.25)',
                                        flexShrink: 0
                                    }}>
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px' }}>
                                            <div style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#94a3b8' }}>
                                                QA Switch (Admin/User)
                                            </div>
                                            <div style={{
                                                fontSize: '12.5px',
                                                fontWeight: '700',
                                                color: getAgentQAStatus(selectedAgentDetails) === 'DONE' ? '#34d399' : '#fbbf24',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '6px'
                                            }}>
                                                <span style={{
                                                    width: '7px',
                                                    height: '7px',
                                                    borderRadius: '50%',
                                                    background: getAgentQAStatus(selectedAgentDetails) === 'DONE' ? '#10b981' : '#f59e0b',
                                                    boxShadow: getAgentQAStatus(selectedAgentDetails) === 'DONE' ? '0 0 8px #10b981' : '0 0 8px #f59e0b'
                                                }} />
                                                {getAgentQAStatus(selectedAgentDetails) === 'DONE' ? 'QA_STATUS: 1 (Done)' : 'QA_STATUS: 0 (Pending)'}
                                            </div>
                                        </div>
                                        <label style={{
                                            position: 'relative',
                                            display: 'inline-block',
                                            width: '50px',
                                            height: '28px',
                                            cursor: 'pointer',
                                            flexShrink: 0,
                                            margin: 0
                                        }}>
                                            <input
                                                type="checkbox"
                                                checked={getAgentQAStatus(selectedAgentDetails) === 'DONE'}
                                                onChange={() => handleToggleQAStatus(selectedAgentDetails)}
                                                style={{ opacity: 0, width: 0, height: 0, position: 'absolute' }}
                                            />
                                            <span style={{
                                                position: 'absolute',
                                                cursor: 'pointer',
                                                top: 0,
                                                left: 0,
                                                right: 0,
                                                bottom: 0,
                                                backgroundColor: getAgentQAStatus(selectedAgentDetails) === 'DONE' ? '#10b981' : '#334155',
                                                transition: 'all 0.3s ease',
                                                borderRadius: '28px',
                                                boxShadow: getAgentQAStatus(selectedAgentDetails) === 'DONE' ? '0 0 12px rgba(16, 185, 129, 0.45)' : 'none',
                                                border: getAgentQAStatus(selectedAgentDetails) === 'DONE' ? '1px solid rgba(16, 185, 129, 0.6)' : '1px solid rgba(255, 255, 255, 0.1)'
                                            }}>
                                                <span style={{
                                                    position: 'absolute',
                                                    height: '20px',
                                                    width: '20px',
                                                    left: getAgentQAStatus(selectedAgentDetails) === 'DONE' ? '25px' : '3px',
                                                    top: '3px',
                                                    backgroundColor: '#ffffff',
                                                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                                    borderRadius: '50%',
                                                    boxShadow: '0 2px 4px rgba(0,0,0,0.3)'
                                                }} />
                                            </span>
                                        </label>
                                    </div>
                                ) : (
                                    <span style={{ fontSize: '12px', color: '#64748b', fontStyle: 'italic', padding: '6px 12px', background: 'rgba(255,255,255,0.03)', borderRadius: '8px' }}>
                                        (QA status managed by Platform Admins & Users)
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Section: Real-time Agent Reputation & Telemetry */}
                        <div style={{ marginBottom: '28px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                                <h3 style={{ fontSize: '16px', color: '#fff', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <ShieldCheck size={18} color="#10b981" /> Agent Reputation & Operational Telemetry
                                </h3>
                                <div style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '7px',
                                    padding: '4px 12px',
                                    borderRadius: '20px',
                                    background: 'rgba(16, 185, 129, 0.1)',
                                    border: '1px solid rgba(16, 185, 129, 0.3)',
                                    fontSize: '11px',
                                    fontWeight: '700',
                                    color: '#34d399'
                                }}>
                                    <span className="live-pulse-dot" /> LIVE ENGINE TELEMETRY
                                </div>
                            </div>

                            <div className="grid" style={{
                                gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                                gap: '12px'
                            }}>
                                {/* 1. When agent was created (Accurate timestamp from AGENT_MASTER_REGISTRY.INSRT_DTM) */}
                                <div className="glass-card telemetry-card" style={{ padding: '16px', background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '8px', fontWeight: '700' }}>
                                        <Clock size={14} color="#60a5fa" /> Created When
                                    </div>
                                    <div style={{ fontSize: '18px', fontWeight: '800', color: '#f8fafc' }}>
                                        {selectedAgentDetails.INSRT_DTM 
                                            ? formatDateDtm(selectedAgentDetails.INSRT_DTM)
                                            : (agentReputation?.createdAtFormatted || (loadingReputation ? 'Loading...' : 'Recently Added'))}
                                    </div>
                                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                                        {selectedAgentDetails.INSRT_DTM && formatTimeDtm(selectedAgentDetails.INSRT_DTM)
                                            ? `Deployed at ${formatTimeDtm(selectedAgentDetails.INSRT_DTM)}`
                                            : (agentReputation?.createdAtTime ? `Deployed at ${agentReputation.createdAtTime}` : (loadingReputation ? 'Fetching telemetry...' : 'Live on Platform'))}
                                    </div>
                                </div>

                                {/* 2. Serving duration (Accurately calculated from AGENT_MASTER_REGISTRY.INSRT_DTM) */}
                                <div className="glass-card telemetry-card" style={{ padding: '16px', background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '8px', fontWeight: '700' }}>
                                        <Zap size={14} color="#fbbf24" /> Serving Duration
                                    </div>
                                    <div style={{ fontSize: '18px', fontWeight: '800', color: '#fbbf24' }}>
                                        {(selectedAgentDetails.INSRT_DTM && calcServingDuration(selectedAgentDetails.INSRT_DTM)?.primary) 
                                            || agentReputation?.servingDurationPrimary 
                                            || (agentReputation?.servingDurationDays ? `${agentReputation.servingDurationDays} Days` : (loadingReputation ? 'Calculating...' : 'Active Service'))}
                                    </div>
                                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                                        {(selectedAgentDetails.INSRT_DTM && calcServingDuration(selectedAgentDetails.INSRT_DTM)?.secondary)
                                            || agentReputation?.servingDurationSecondary 
                                            || agentReputation?.servingDurationFormatted 
                                            || 'Continuous Active Service'}
                                    </div>
                                </div>

                                {/* 3. How many users used till now */}
                                <div className="glass-card telemetry-card" style={{ padding: '16px', background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '8px', fontWeight: '700' }}>
                                        <Users size={14} color="#a78bfa" /> Users Used Till Now
                                    </div>
                                    <div style={{ fontSize: '18px', fontWeight: '800', color: '#c084fc' }}>
                                        {agentReputation ? `${agentReputation.totalUsersUsed} Users` : (loadingReputation ? '...' : '1 User')}
                                    </div>
                                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                                        {agentReputation?.totalExecutions ? `${agentReputation.totalExecutions}+ Total executions` : 'Active executions'}
                                    </div>
                                </div>

                                {/* 4. Active users right now for this agent */}
                                <div className="glass-card telemetry-card" style={{ padding: '16px', background: 'rgba(16, 185, 129, 0.06)', border: '1px solid rgba(16, 185, 129, 0.28)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#34d399', textTransform: 'uppercase', marginBottom: '8px', fontWeight: '700' }}>
                                        <Activity size={14} color="#34d399" /> Active Users Right Now
                                    </div>
                                    <div style={{ fontSize: '18px', fontWeight: '800', color: '#34d399', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <span className="live-pulse-dot" />
                                        {agentReputation ? `${agentReputation.activeUsersNow} Online` : '1 Online'}
                                    </div>
                                    <div style={{ fontSize: '11px', color: '#6ee7b7', marginTop: '4px' }}>
                                        Current live operators
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Section: Functionality Description */}
                        <div style={{ marginBottom: '26px' }}>
                            <h3 style={{ fontSize: '16px', color: '#fff', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Sparkles size={18} color="var(--primary)" /> Agent Overview & Capabilities
                            </h3>
                            <div style={{
                                background: 'rgba(255, 255, 255, 0.03)',
                                border: '1px solid rgba(255, 255, 255, 0.08)',
                                borderRadius: '12px',
                                padding: '18px',
                                color: '#cbd5e1',
                                lineHeight: '1.65',
                                fontSize: '14px'
                            }}>
                                {selectedAgentDetails.AGENT_SUMMARY || selectedAgentDetails.agent_summary || selectedAgentDetails.FUNCTIONALITY_DESCRIPTION || selectedAgentDetails.DESC || 'This autonomous agent is registered in AGENT_MASTER_REGISTRY to automate high-volume workflows, perform intelligent decision routing, and deliver standardized outputs.'}
                            </div>
                        </div>

                        {/* Section: Interactive Architecture / Workflow Preview */}
                        <div style={{ marginBottom: '28px' }}>
                            <h3 style={{ fontSize: '16px', color: '#fff', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Layers size={18} color="var(--primary)" /> Execution Pipeline & Interface
                            </h3>
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: '1fr auto 1fr auto 1fr',
                                alignItems: 'center',
                                gap: '10px',
                                background: 'rgba(15, 23, 42, 0.6)',
                                border: '1px solid rgba(139, 92, 246, 0.25)',
                                borderRadius: '14px',
                                padding: '18px 14px'
                            }}>
                                <div style={{ textAlign: 'center', padding: '10px' }}>
                                    <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(59, 130, 246, 0.15)', border: '1px solid rgba(59, 130, 246, 0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px' }}>
                                        <Zap size={20} color="#60a5fa" />
                                    </div>
                                    <div style={{ fontSize: '12px', fontWeight: '700', color: '#fff' }}>1. Ingestion</div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>API, Event, or Schedule</div>
                                </div>
                                <ArrowRight size={18} color="var(--primary)" style={{ opacity: 0.7 }} />
                                <div style={{ textAlign: 'center', padding: '10px' }}>
                                    <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(139, 92, 246, 0.15)', border: '1px solid rgba(139, 92, 246, 0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px' }}>
                                        <Cpu size={20} color="var(--primary)" />
                                    </div>
                                    <div style={{ fontSize: '12px', fontWeight: '700', color: '#fff' }}>2. AI Execution</div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>Reasoning & Validation</div>
                                </div>
                                <ArrowRight size={18} color="var(--primary)" style={{ opacity: 0.7 }} />
                                <div style={{ textAlign: 'center', padding: '10px' }}>
                                    <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px' }}>
                                        <CheckCircle size={20} color="#34d399" />
                                    </div>
                                    <div style={{ fontSize: '12px', fontWeight: '700', color: '#fff' }}>3. Automated Action</div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>DB Sync / Alerts / Output</div>
                                </div>
                            </div>
                        </div>

                        {/* Section: Application Interface Images & Videos (Multi-media supported) */}
                        {(() => {
                            const media = getAgentMedia(selectedAgentDetails, 'AGENT');
                            const images = media.images || [];
                            const activeImg = images[activeImageIndex] || images[0] || (media.image_url ? { url: media.image_url, caption: '' } : null);
                            const currentImgIdx = activeImg ? images.findIndex(img => (img.id || img.url) === (activeImg.id || activeImg.url)) : -1;

                            const videos = media.videos || [];
                            const activeVid = videos[activeVideoIndex] || videos[0] || (media.video_url ? { url: media.video_url, caption: '' } : null);

                            // Build combined media list for seamless cross-navigation when expanded
                            const combinedMedia = [
                                ...images.map((img, i) => ({
                                    ...img,
                                    mediaType: 'IMAGE',
                                    displayLabel: `Image ${i + 1} of ${images.length}`,
                                    typeIndex: i
                                })),
                                ...videos.map((vid, i) => ({
                                    ...vid,
                                    mediaType: 'VIDEO',
                                    displayLabel: `Video ${i + 1} of ${videos.length}`,
                                    typeIndex: i
                                }))
                            ];

                            return (
                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))',
                                    gap: '22px',
                                    marginBottom: '28px'
                                }}>
                                    {/* Multi-Image Gallery Section */}
                                    <div className="glass-card" style={{ padding: '22px', background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(59, 130, 246, 0.22)', borderRadius: '16px', display: 'flex', flexDirection: 'column' }}>
                                        {/* Card Header Toolbar with unified button UI */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                                <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#fff', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <Image size={17} color="#60a5fa" /> Application Interface Preview
                                                </h3>
                                                {images.length > 0 && (
                                                    <span style={{
                                                        fontSize: '11px',
                                                        fontWeight: '600',
                                                        background: 'rgba(59, 130, 246, 0.12)',
                                                        color: '#93c5fd',
                                                        padding: '2px 8px',
                                                        borderRadius: '6px',
                                                        border: '1px solid rgba(59, 130, 246, 0.25)',
                                                        whiteSpace: 'nowrap'
                                                    }}>
                                                        {images.length} {images.length === 1 ? 'Image' : 'Images'}
                                                    </span>
                                                )}
                                            </div>

                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                {canAddOrChangeImage && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setMediaModal({ agent: selectedAgentDetails, type: 'IMAGE', targetType: 'AGENT' })}
                                                        style={{
                                                            height: '32px',
                                                            padding: '0 12px',
                                                            fontSize: '12px',
                                                            fontWeight: '600',
                                                            color: '#93c5fd',
                                                            background: 'rgba(59, 130, 246, 0.15)',
                                                            border: '1px solid rgba(59, 130, 246, 0.35)',
                                                            borderRadius: '8px',
                                                            cursor: 'pointer',
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            gap: '6px',
                                                            transition: 'all 0.2s ease',
                                                            boxShadow: '0 2px 6px rgba(0, 0, 0, 0.2)'
                                                        }}
                                                        onMouseEnter={e => {
                                                            e.currentTarget.style.background = 'rgba(59, 130, 246, 0.25)';
                                                            e.currentTarget.style.borderColor = '#60a5fa';
                                                        }}
                                                        onMouseLeave={e => {
                                                            e.currentTarget.style.background = 'rgba(59, 130, 246, 0.15)';
                                                            e.currentTarget.style.borderColor = 'rgba(59, 130, 246, 0.35)';
                                                        }}
                                                    >
                                                        <UploadCloud size={14} /> {images.length > 0 ? 'Manage / Add Images' : 'Add Image'}
                                                    </button>
                                                )}
                                                {canDeleteMedia && activeImg && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveMedia(selectedAgentDetails.ID || selectedAgentDetails.AIA_AGENT_ID, 'IMAGE', activeImg.id || activeImg.url)}
                                                        style={{
                                                            height: '32px',
                                                            width: '32px',
                                                            padding: 0,
                                                            fontSize: '12px',
                                                            color: '#f87171',
                                                            background: 'rgba(239, 68, 68, 0.12)',
                                                            border: '1px solid rgba(239, 68, 68, 0.3)',
                                                            borderRadius: '8px',
                                                            cursor: 'pointer',
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            transition: 'all 0.2s ease'
                                                        }}
                                                        onMouseEnter={e => {
                                                            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.25)';
                                                            e.currentTarget.style.borderColor = '#ef4444';
                                                        }}
                                                        onMouseLeave={e => {
                                                            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.12)';
                                                            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)';
                                                        }}
                                                        title="Remove current image"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        {activeImg ? (
                                            <div>
                                                {/* Main Active Image Display */}
                                                <div
                                                    style={{
                                                        position: 'relative',
                                                        borderRadius: '14px',
                                                        overflow: 'hidden',
                                                        border: '1px solid rgba(59, 130, 246, 0.3)',
                                                        background: '#090d16',
                                                        boxShadow: '0 8px 30px rgba(0, 0, 0, 0.5)',
                                                        cursor: 'pointer'
                                                    }}
                                                    onClick={() => openExpandedMedia(activeImg, 'IMAGE', combinedMedia)}
                                                >
                                                    <img
                                                        src={formatMediaSrc(activeImg.url)}
                                                        alt={activeImg.caption || `${selectedAgentDetails.AIA_AGENT_NAME} interface`}
                                                        style={{
                                                            width: '100%',
                                                            maxHeight: '360px',
                                                            objectFit: 'contain',
                                                            background: '#04070f',
                                                            display: 'block'
                                                        }}
                                                        onError={(e) => {
                                                            e.target.style.display = 'none';
                                                        }}
                                                    />

                                                    {/* Comment / Caption badge if present */}
                                                    {activeImg.caption && (
                                                        <div style={{
                                                            position: 'absolute',
                                                            top: '12px',
                                                            left: '12px',
                                                            right: '12px',
                                                            background: 'rgba(15, 23, 42, 0.88)',
                                                            backdropFilter: 'blur(10px)',
                                                            padding: '8px 14px',
                                                            borderRadius: '10px',
                                                            border: '1px solid rgba(255, 255, 255, 0.18)',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: '8px',
                                                            boxShadow: '0 4px 14px rgba(0,0,0,0.5)',
                                                            zIndex: 2
                                                        }}>
                                                            <span style={{ fontSize: '13px', color: '#60a5fa', fontWeight: '700' }}>💬 Note:</span>
                                                            <span style={{ fontSize: '13px', color: '#f8fafc', fontWeight: '500' }}>{activeImg.caption}</span>
                                                        </div>
                                                    )}

                                                    {/* Image counter indicator */}
                                                    <div style={{
                                                        position: 'absolute',
                                                        bottom: '10px',
                                                        left: '10px',
                                                        background: 'rgba(15, 23, 42, 0.85)',
                                                        backdropFilter: 'blur(8px)',
                                                        padding: '4px 10px',
                                                        borderRadius: '8px',
                                                        border: '1px solid rgba(255, 255, 255, 0.12)',
                                                        fontSize: '11px',
                                                        fontWeight: '600',
                                                        color: '#cbd5e1',
                                                        zIndex: 2
                                                    }}>
                                                        Image {currentImgIdx >= 0 ? currentImgIdx + 1 : 1} of {images.length || 1}
                                                    </div>

                                                    {/* Click to expand button */}
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            openExpandedMedia(activeImg, 'IMAGE', combinedMedia);
                                                        }}
                                                        style={{
                                                            position: 'absolute',
                                                            bottom: '10px',
                                                            right: '10px',
                                                            background: 'rgba(15, 23, 42, 0.88)',
                                                            backdropFilter: 'blur(8px)',
                                                            padding: '6px 12px',
                                                            borderRadius: '8px',
                                                            border: '1px solid rgba(255, 255, 255, 0.18)',
                                                            fontSize: '12px',
                                                            fontWeight: '600',
                                                            color: '#e2e8f0',
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            gap: '6px',
                                                            cursor: 'pointer',
                                                            zIndex: 3,
                                                            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.4)',
                                                            transition: 'all 0.2s ease'
                                                        }}
                                                        onMouseEnter={e => {
                                                            e.currentTarget.style.background = 'rgba(59, 130, 246, 0.35)';
                                                            e.currentTarget.style.borderColor = '#60a5fa';
                                                            e.currentTarget.style.color = '#fff';
                                                        }}
                                                        onMouseLeave={e => {
                                                            e.currentTarget.style.background = 'rgba(15, 23, 42, 0.88)';
                                                            e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.18)';
                                                            e.currentTarget.style.color = '#e2e8f0';
                                                        }}
                                                    >
                                                        <Maximize2 size={13} /> Click to expand
                                                    </button>
                                                </div>

                                                {/* Thumbnail Strip (supports 15+ images) */}
                                                {images.length > 1 && (
                                                    <div style={{
                                                        display: 'flex',
                                                        gap: '8px',
                                                        marginTop: '10px',
                                                        overflowX: 'auto',
                                                        paddingBottom: '6px',
                                                        alignItems: 'center'
                                                    }}>
                                                        {images.map((img, idx) => {
                                                            const isCur = (activeImg.id || activeImg.url) === (img.id || img.url);
                                                            return (
                                                                <div
                                                                    key={img.id || idx}
                                                                    onClick={() => setActiveImageIndex(idx)}
                                                                    style={{
                                                                        width: '74px',
                                                                        height: '52px',
                                                                        borderRadius: '8px',
                                                                        overflow: 'hidden',
                                                                        border: `2px solid ${isCur ? '#3b82f6' : 'rgba(255, 255, 255, 0.12)'}`,
                                                                        opacity: isCur ? 1 : 0.6,
                                                                        transform: isCur ? 'scale(1.03)' : 'scale(1)',
                                                                        transition: 'all 0.2s ease',
                                                                        cursor: 'pointer',
                                                                        flexShrink: 0,
                                                                        position: 'relative',
                                                                        background: '#000'
                                                                    }}
                                                                    title={img.caption || `Screenshot #${idx + 1}`}
                                                                >
                                                                    <img src={formatMediaSrc(img.url)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                                    <span style={{ position: 'absolute', bottom: '2px', right: '3px', background: 'rgba(0,0,0,0.7)', fontSize: '9px', padding: '1px 4px', borderRadius: '3px', color: '#fff' }}>
                                                                        {idx + 1}
                                                                    </span>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                )}
                                            </div>
                                        ) : canAddOrChangeImage ? (
                                            <div
                                                onClick={() => setMediaModal({ agent: selectedAgentDetails, type: 'IMAGE', targetType: 'AGENT' })}
                                                style={{
                                                    padding: '28px 20px',
                                                    borderRadius: '14px',
                                                    border: '2px dashed rgba(59, 130, 246, 0.35)',
                                                    background: 'rgba(59, 130, 246, 0.03)',
                                                    textAlign: 'center',
                                                    cursor: 'pointer',
                                                    transition: 'all 0.2s ease'
                                                }}
                                                onMouseEnter={e => e.currentTarget.style.borderColor = '#60a5fa'}
                                                onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(59, 130, 246, 0.35)'}
                                            >
                                                <Image size={32} color="#60a5fa" style={{ opacity: 0.7, margin: '0 auto 8px', display: 'block' }} />
                                                <div style={{ fontSize: '14px', fontWeight: '600', color: '#e2e8f0', marginBottom: '4px' }}>
                                                    No Interface Images Added Yet
                                                </div>
                                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '14px' }}>
                                                    Upload multiple interface screenshots (up to 15+) with optional comments to showcase this agent's application.
                                                </div>
                                                <button
                                                    type="button"
                                                    className="btn-primary"
                                                    style={{ padding: '8px 16px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px', pointerEvents: 'none' }}
                                                >
                                                    <UploadCloud size={14} /> Add Interface Images
                                                </button>
                                            </div>
                                        ) : (
                                            <div
                                                style={{
                                                    padding: '26px 20px',
                                                    borderRadius: '14px',
                                                    border: '1px dashed rgba(255, 255, 255, 0.12)',
                                                    background: 'rgba(255, 255, 255, 0.02)',
                                                    textAlign: 'center'
                                                }}
                                            >
                                                <Image size={28} color="#94a3b8" style={{ opacity: 0.6, margin: '0 auto 8px', display: 'block' }} />
                                                <div style={{ fontSize: '13px', color: '#cbd5e1' }}>
                                                    UI interface screenshots will be attached to this agent.
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Multi-Video Section (supports 5+ videos with comments) */}
                                    <div className="glass-card" style={{ padding: '22px', background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(167, 139, 250, 0.22)', borderRadius: '16px', display: 'flex', flexDirection: 'column' }}>
                                        {/* Video Card Header Toolbar */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                                <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#fff', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <Video size={17} color="#a78bfa" /> Application Working Demo Video
                                                </h3>
                                                {videos.length > 0 && (
                                                    <span style={{
                                                        fontSize: '11px',
                                                        fontWeight: '600',
                                                        background: 'rgba(167, 139, 250, 0.12)',
                                                        color: '#c4b5fd',
                                                        padding: '2px 8px',
                                                        borderRadius: '6px',
                                                        border: '1px solid rgba(167, 139, 250, 0.25)',
                                                        whiteSpace: 'nowrap'
                                                    }}>
                                                        {videos.length} {videos.length === 1 ? 'Video' : 'Videos'}
                                                    </span>
                                                )}
                                            </div>

                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                {canManageVideos && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setMediaModal({ agent: selectedAgentDetails, type: 'VIDEO', targetType: 'AGENT' })}
                                                        style={{
                                                            height: '32px',
                                                            padding: '0 12px',
                                                            fontSize: '12px',
                                                            fontWeight: '600',
                                                            color: '#c4b5fd',
                                                            background: 'rgba(167, 139, 250, 0.15)',
                                                            border: '1px solid rgba(167, 139, 250, 0.35)',
                                                            borderRadius: '8px',
                                                            cursor: 'pointer',
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            gap: '6px',
                                                            transition: 'all 0.2s ease',
                                                            boxShadow: '0 2px 6px rgba(0, 0, 0, 0.2)'
                                                        }}
                                                        onMouseEnter={e => {
                                                            e.currentTarget.style.background = 'rgba(167, 139, 250, 0.25)';
                                                            e.currentTarget.style.borderColor = '#a78bfa';
                                                        }}
                                                        onMouseLeave={e => {
                                                            e.currentTarget.style.background = 'rgba(167, 139, 250, 0.15)';
                                                            e.currentTarget.style.borderColor = 'rgba(167, 139, 250, 0.35)';
                                                        }}
                                                    >
                                                        <UploadCloud size={14} /> {videos.length > 0 ? 'Manage / Add Videos' : 'Add Demo Video'}
                                                    </button>
                                                )}
                                                {canDeleteMedia && activeVid && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveMedia(selectedAgentDetails.ID || selectedAgentDetails.AIA_AGENT_ID, 'VIDEO', activeVid.id || activeVid.url)}
                                                        style={{
                                                            height: '32px',
                                                            width: '32px',
                                                            padding: 0,
                                                            fontSize: '12px',
                                                            color: '#f87171',
                                                            background: 'rgba(239, 68, 68, 0.12)',
                                                            border: '1px solid rgba(239, 68, 68, 0.3)',
                                                            borderRadius: '8px',
                                                            cursor: 'pointer',
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            transition: 'all 0.2s ease'
                                                        }}
                                                        onMouseEnter={e => {
                                                            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.25)';
                                                            e.currentTarget.style.borderColor = '#ef4444';
                                                        }}
                                                        onMouseLeave={e => {
                                                            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.12)';
                                                            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)';
                                                        }}
                                                        title="Remove current video"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        {activeVid ? (
                                            <div>
                                                {/* Video Switcher Tabs (if more than 1 video) */}
                                                {videos.length > 1 && (
                                                    <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '8px', marginBottom: '10px' }}>
                                                        {videos.map((vid, vIdx) => {
                                                            const isCur = (activeVid.id || activeVid.url) === (vid.id || vid.url);
                                                            return (
                                                                <button
                                                                    key={vid.id || vIdx}
                                                                    type="button"
                                                                    onClick={() => setActiveVideoIndex(vIdx)}
                                                                    style={{
                                                                        height: '32px',
                                                                        padding: '0 12px',
                                                                        borderRadius: '8px',
                                                                        border: isCur ? '1px solid #a78bfa' : '1px solid rgba(255, 255, 255, 0.1)',
                                                                        background: isCur ? 'rgba(167, 139, 250, 0.22)' : 'rgba(255, 255, 255, 0.04)',
                                                                        color: isCur ? '#fff' : '#94a3b8',
                                                                        fontSize: '12px',
                                                                        fontWeight: isCur ? '700' : '500',
                                                                        cursor: 'pointer',
                                                                        display: 'inline-flex',
                                                                        alignItems: 'center',
                                                                        gap: '6px',
                                                                        whiteSpace: 'nowrap',
                                                                        flexShrink: 0,
                                                                        transition: 'all 0.15s ease'
                                                                    }}
                                                                >
                                                                    <Play size={12} color={isCur ? '#c4b5fd' : '#94a3b8'} />
                                                                    {vid.caption ? (vid.caption.length > 25 ? vid.caption.substring(0, 25) + '...' : vid.caption) : `Demo Video #${vIdx + 1}`}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                )}

                                                {/* Active Video Player with Expand Button */}
                                                <div
                                                    style={{
                                                        position: 'relative',
                                                        borderRadius: '14px',
                                                        overflow: 'hidden',
                                                        border: '1px solid rgba(167, 139, 250, 0.3)',
                                                        background: '#090d16',
                                                        boxShadow: '0 8px 30px rgba(0, 0, 0, 0.5)'
                                                    }}
                                                >
                                                    {getYouTubeEmbedUrl(activeVid.url) ? (
                                                        <iframe
                                                            key={activeVid.id || activeVid.url}
                                                            src={getYouTubeEmbedUrl(activeVid.url)}
                                                            title={`${selectedAgentDetails.AIA_AGENT_NAME} demo video`}
                                                            style={{ width: '100%', height: '340px', border: 'none', display: 'block' }}
                                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                            allowFullScreen
                                                        />
                                                    ) : (
                                                        <video
                                                            key={activeVid.id || activeVid.url}
                                                            controls
                                                            playsInline
                                                            preload="metadata"
                                                            style={{ width: '100%', maxHeight: '360px', background: '#000', display: 'block' }}
                                                            src={formatMediaSrc(activeVid.url)}
                                                        >
                                                            Your browser does not support the video tag.
                                                        </video>
                                                    )}

                                                    {/* Expand Video Button */}
                                                    <button
                                                        type="button"
                                                        onClick={() => openExpandedMedia(activeVid, 'VIDEO', combinedMedia)}
                                                        style={{
                                                            position: 'absolute',
                                                            top: '10px',
                                                            right: '10px',
                                                            background: 'rgba(15, 23, 42, 0.88)',
                                                            backdropFilter: 'blur(8px)',
                                                            padding: '6px 12px',
                                                            borderRadius: '8px',
                                                            border: '1px solid rgba(167, 139, 250, 0.35)',
                                                            fontSize: '12px',
                                                            fontWeight: '600',
                                                            color: '#c4b5fd',
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            gap: '6px',
                                                            cursor: 'pointer',
                                                            zIndex: 4,
                                                            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.5)',
                                                            transition: 'all 0.2s ease'
                                                        }}
                                                        onMouseEnter={e => {
                                                            e.currentTarget.style.background = 'rgba(167, 139, 250, 0.35)';
                                                            e.currentTarget.style.borderColor = '#a78bfa';
                                                            e.currentTarget.style.color = '#fff';
                                                        }}
                                                        onMouseLeave={e => {
                                                            e.currentTarget.style.background = 'rgba(15, 23, 42, 0.88)';
                                                            e.currentTarget.style.borderColor = 'rgba(167, 139, 250, 0.35)';
                                                            e.currentTarget.style.color = '#c4b5fd';
                                                        }}
                                                    >
                                                        <Maximize2 size={13} /> Expand Video
                                                    </button>

                                                    {/* Video comment note bar if present */}
                                                    {activeVid.caption && (
                                                        <div style={{
                                                            padding: '10px 14px',
                                                            background: 'rgba(15, 23, 42, 0.95)',
                                                            borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: '8px'
                                                        }}>
                                                            <span style={{ fontSize: '13px', color: '#a78bfa', fontWeight: '700' }}>🎬 Walkthrough Note:</span>
                                                            <span style={{ fontSize: '13px', color: '#f8fafc' }}>{activeVid.caption}</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ) : canManageVideos ? (
                                            <div
                                                onClick={() => setMediaModal({ agent: selectedAgentDetails, type: 'VIDEO', targetType: 'AGENT' })}
                                                style={{
                                                    padding: '28px 20px',
                                                    borderRadius: '14px',
                                                    border: '2px dashed rgba(167, 139, 250, 0.35)',
                                                    background: 'rgba(167, 139, 250, 0.03)',
                                                    textAlign: 'center',
                                                    cursor: 'pointer',
                                                    transition: 'all 0.2s ease'
                                                }}
                                                onMouseEnter={e => e.currentTarget.style.borderColor = '#a78bfa'}
                                                onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(167, 139, 250, 0.35)'}
                                            >
                                                <Video size={32} color="#a78bfa" style={{ opacity: 0.7, margin: '0 auto 8px', display: 'block' }} />
                                                <div style={{ fontSize: '14px', fontWeight: '600', color: '#e2e8f0', marginBottom: '4px' }}>
                                                    No Demo Videos Added Yet
                                                </div>
                                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '14px' }}>
                                                    Upload multiple MP4/WebM walkthroughs (up to 5+) or paste YouTube links to show this agent in action.
                                                </div>
                                                <button
                                                    type="button"
                                                    className="btn-primary"
                                                    style={{ padding: '8px 16px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px', pointerEvents: 'none', background: 'linear-gradient(135deg, #8b5cf6, #6366f1)' }}
                                                >
                                                    <UploadCloud size={14} /> Add Demo Videos
                                                </button>
                                            </div>
                                        ) : (
                                            <div
                                                style={{
                                                    padding: '26px 20px',
                                                    borderRadius: '14px',
                                                    border: '1px dashed rgba(255, 255, 255, 0.12)',
                                                    background: 'rgba(255, 255, 255, 0.02)',
                                                    textAlign: 'center'
                                                }}
                                            >
                                                <Video size={28} color="#94a3b8" style={{ opacity: 0.6, margin: '0 auto 8px', display: 'block' }} />
                                                <div style={{ fontSize: '13px', color: '#cbd5e1' }}>
                                                    Working video demonstrations will be attached to this agent.
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })()}

                        {/* Section: Technical Usage & Integration */}
                        {selectedAgentDetails.USAGE && (
                            <div style={{ marginBottom: '28px' }}>
                                <h3 style={{ fontSize: '16px', color: '#fff', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <Activity size={18} color="var(--primary)" /> Deployment & Integration Guide
                                </h3>
                                <div style={{
                                    background: 'rgba(0, 0, 0, 0.4)',
                                    border: '1px solid rgba(255, 255, 255, 0.08)',
                                    borderRadius: '10px',
                                    padding: '14px 18px',
                                    fontSize: '13px',
                                    color: '#94a3b8',
                                    fontFamily: 'monospace',
                                    whiteSpace: 'pre-wrap',
                                    lineHeight: '1.5'
                                }}>
                                    {selectedAgentDetails.USAGE}
                                </div>
                            </div>
                        )}

                        {/* Modal Action Buttons Area */}
                        <div style={{ marginTop: '28px', paddingTop: '20px', borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
                            {/* Primary Hero Button: Launch Live Agent Application */}
                            {getAgentLaunchUrl(selectedAgentDetails) && (
                                <div style={{ marginBottom: '12px' }}>
                                    <a
                                        href={getAgentLaunchUrl(selectedAgentDetails) || '#'}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="btn-primary"
                                        style={{
                                            width: '100%',
                                            minHeight: '48px',
                                            padding: '13px 24px',
                                            fontSize: '15px',
                                            fontWeight: '700',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '10px',
                                            textDecoration: 'none',
                                            borderRadius: '12px',
                                            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                            boxShadow: '0 4px 20px rgba(16, 185, 129, 0.45)',
                                            color: '#ffffff',
                                            letterSpacing: '0.2px',
                                            whiteSpace: 'nowrap',
                                            transition: 'all 0.2s ease',
                                            cursor: 'pointer'
                                        }}
                                        onMouseEnter={e => {
                                            e.currentTarget.style.transform = 'translateY(-2px)';
                                            e.currentTarget.style.boxShadow = '0 6px 26px rgba(16, 185, 129, 0.65)';
                                        }}
                                        onMouseLeave={e => {
                                            e.currentTarget.style.transform = 'translateY(0)';
                                            e.currentTarget.style.boxShadow = '0 4px 20px rgba(16, 185, 129, 0.45)';
                                        }}
                                        onClick={(e) => {
                                            const url = getAgentLaunchUrl(selectedAgentDetails);
                                            if (!url || url === '#') {
                                                e.preventDefault();
                                                alert('Live application URL is currently configuring for this agent.');
                                                return;
                                            }
                                            try {
                                                sendHeartbeat(selectedAgentDetails.ID || selectedAgentDetails.AIA_AGENT_ID, '/marketplace/launch');
                                            } catch (err) {}
                                        }}
                                    >
                                        <ExternalLink size={18} /> Launch Live Agent Application
                                        <span style={{
                                            fontSize: '11px',
                                            fontWeight: '600',
                                            background: 'rgba(255, 255, 255, 0.2)',
                                            padding: '2px 8px',
                                            borderRadius: '20px',
                                            marginLeft: '4px'
                                        }}>
                                            Live Portal ↗
                                        </span>
                                    </a>
                                </div>
                            )}

                            {/* Secondary Action Toolbar: Symmetrical, Balanced Grid */}
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                                gap: '12px',
                                alignItems: 'center'
                            }}>
                                {isClient ? (
                                    <>
                                        {clientRequestedAgents.includes(Number(selectedAgentDetails.AIA_AGENT_ID || selectedAgentDetails.id || selectedAgentDetails.ID)) ? (
                                            <div
                                                style={{
                                                    minHeight: '42px',
                                                    padding: '11px 16px',
                                                    borderRadius: '10px',
                                                    background: 'rgba(16, 185, 129, 0.15)',
                                                    border: '1px solid rgba(16, 185, 129, 0.4)',
                                                    color: '#34d399',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    gap: '6px',
                                                    fontWeight: '700',
                                                    fontSize: '13px',
                                                    whiteSpace: 'nowrap'
                                                }}
                                            >
                                                <CheckCircle2 size={16} /> Requested
                                            </div>
                                        ) : (
                                            <button
                                                className="btn-primary"
                                                style={{
                                                    minHeight: '42px',
                                                    padding: '11px 16px',
                                                    fontSize: '13px',
                                                    fontWeight: '700',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    gap: '6px',
                                                    cursor: 'pointer',
                                                    borderRadius: '10px',
                                                    whiteSpace: 'nowrap',
                                                    boxShadow: '0 4px 16px rgba(99, 102, 241, 0.35)'
                                                }}
                                                disabled={requestingAgentId === Number(selectedAgentDetails.AIA_AGENT_ID || selectedAgentDetails.id || selectedAgentDetails.ID)}
                                                onClick={() => handleRequestAgent(selectedAgentDetails)}
                                            >
                                                <Sparkles size={15} />
                                                {requestingAgentId === Number(selectedAgentDetails.AIA_AGENT_ID || selectedAgentDetails.id || selectedAgentDetails.ID)
                                                    ? 'Recording...'
                                                    : 'Request Agent'}
                                            </button>
                                        )}
                                        <button
                                            className="glass-card"
                                            style={{
                                                minHeight: '42px',
                                                padding: '11px 16px',
                                                fontSize: '13px',
                                                fontWeight: '600',
                                                color: 'white',
                                                background: 'rgba(255, 255, 255, 0.07)',
                                                border: '1px solid rgba(255, 255, 255, 0.15)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '6px',
                                                cursor: 'pointer',
                                                borderRadius: '10px',
                                                whiteSpace: 'nowrap'
                                            }}
                                            onClick={() => {
                                                setSelectedAgentDetails(null);
                                                navigate('/roi');
                                            }}
                                        >
                                            <DollarSign size={15} /> Calculate ROI
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        {canHireExperts && (
                                            <button
                                                className="btn-primary"
                                                style={{
                                                    minHeight: '42px',
                                                    padding: '11px 16px',
                                                    fontSize: '13px',
                                                    fontWeight: '700',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    gap: '6px',
                                                    cursor: 'pointer',
                                                    borderRadius: '10px',
                                                    whiteSpace: 'nowrap'
                                                }}
                                                onClick={() => {
                                                    const defaultExp = experts[0] || { name: 'Assigned AI Engineer', ratingTotal: 4.9 };
                                                    setHiringModal({ expert: defaultExp, type: 'AGENT' });
                                                    setHireForm({ targetId: selectedAgentDetails.AIA_AGENT_ID });
                                                    setSelectedAgentDetails(null);
                                                }}
                                            >
                                                <Users size={15} /> Hire Expert
                                            </button>
                                        )}
                                        {canAddOrChangeImage && (
                                            <button
                                                className="glass-card"
                                                style={{
                                                    minHeight: '42px',
                                                    padding: '11px 16px',
                                                    fontSize: '13px',
                                                    fontWeight: '600',
                                                    color: '#60a5fa',
                                                    background: 'rgba(59, 130, 246, 0.12)',
                                                    border: '1px solid rgba(59, 130, 246, 0.35)',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    gap: '6px',
                                                    cursor: 'pointer',
                                                    borderRadius: '10px',
                                                    whiteSpace: 'nowrap'
                                                }}
                                                onClick={() => setMediaModal({ agent: selectedAgentDetails, type: 'IMAGE', targetType: 'AGENT' })}
                                            >
                                                <Image size={15} /> {getAgentMedia(selectedAgentDetails, 'AGENT')?.image_url ? 'Change Image' : 'Add Image'}
                                            </button>
                                        )}
                                        {canManageVideos && (
                                            <button
                                                className="glass-card"
                                                style={{
                                                    minHeight: '42px',
                                                    padding: '11px 16px',
                                                    fontSize: '13px',
                                                    fontWeight: '600',
                                                    color: '#a78bfa',
                                                    background: 'rgba(139, 92, 246, 0.12)',
                                                    border: '1px solid rgba(139, 92, 246, 0.35)',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    gap: '6px',
                                                    cursor: 'pointer',
                                                    borderRadius: '10px',
                                                    whiteSpace: 'nowrap'
                                                }}
                                                onClick={() => setMediaModal({ agent: selectedAgentDetails, type: 'VIDEO', targetType: 'AGENT' })}
                                            >
                                                <Video size={15} /> {getAgentMedia(selectedAgentDetails, 'AGENT')?.video_url ? 'Change Video' : 'Add Demo Video'}
                                            </button>
                                        )}
                                        <button
                                            className="glass-card"
                                            style={{
                                                minHeight: '42px',
                                                padding: '11px 16px',
                                                fontSize: '13px',
                                                fontWeight: '600',
                                                color: 'white',
                                                background: 'rgba(255, 255, 255, 0.07)',
                                                border: '1px solid rgba(255, 255, 255, 0.15)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '6px',
                                                cursor: 'pointer',
                                                borderRadius: '10px',
                                                whiteSpace: 'nowrap'
                                            }}
                                            onClick={() => {
                                                setSelectedAgentDetails(null);
                                                navigate('/roi');
                                            }}
                                        >
                                            <DollarSign size={15} /> Calculate ROI
                                        </button>
                                        {(isAdmin || isUser) && (
                                            <button
                                                className="glass-card"
                                                style={{
                                                    minHeight: '44px',
                                                    padding: '11px 18px',
                                                    fontSize: '13px',
                                                    fontWeight: '700',
                                                    color: getAgentQAStatus(selectedAgentDetails) === 'DONE' ? '#34d399' : '#fbbf24',
                                                    background: getAgentQAStatus(selectedAgentDetails) === 'DONE' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)',
                                                    border: getAgentQAStatus(selectedAgentDetails) === 'DONE' ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid rgba(245, 158, 11, 0.35)',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    gap: '8px',
                                                    cursor: 'pointer',
                                                    borderRadius: '10px',
                                                    whiteSpace: 'nowrap'
                                                }}
                                                onClick={() => handleToggleQAStatus(selectedAgentDetails)}
                                                title={getAgentQAStatus(selectedAgentDetails) === 'DONE' ? 'QA Status: Certified Done (Click to switch to Pending)' : 'QA Status: Pending Review (Click to certify Passed)'}
                                            >
                                                <ShieldCheck size={16} />
                                                {getAgentQAStatus(selectedAgentDetails) === 'DONE' ? 'QA: Passed' : 'QA: Pending'}
                                            </button>
                                        )}
                                    </>
                                )}
                                <button
                                    className="nav-link"
                                    style={{
                                        minHeight: '42px',
                                        padding: '11px 18px',
                                        background: 'rgba(255, 255, 255, 0.04)',
                                        border: '1px solid rgba(255, 255, 255, 0.12)',
                                        color: '#cbd5e1',
                                        fontSize: '13px',
                                        fontWeight: '600',
                                        borderRadius: '10px',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        whiteSpace: 'nowrap'
                                    }}
                                    onClick={() => setSelectedAgentDetails(null)}
                                >
                                    Close
                                </button>
                            </div>
                        </div>

                        {/* Dedicated Agent Feedback & Ratings Window (below Calculate ROI and Close button) */}
                        <AgentFeedbackSection
                            agent={selectedAgentDetails}
                            currentUserRole={userRole}
                            currentUserId={clientId}
                        />
                    </div>
                </div>
            )}

            {/* App Details Modal */}
            {selectedAppDetails && (
                <div
                    className="modal-overlay"
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(5, 5, 15, 0.88)',
                        backdropFilter: 'blur(10px)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 1000,
                        padding: '20px'
                    }}
                    onClick={() => setSelectedAppDetails(null)}
                >
                    <div
                        className="glass-card"
                        style={{
                            maxWidth: '750px',
                            width: '100%',
                            maxHeight: '88vh',
                            overflowY: 'auto',
                            padding: '36px',
                            position: 'relative',
                            border: '1px solid rgba(255, 255, 255, 0.09)',
                            boxShadow: '0 30px 80px rgba(0, 0, 0, 0.95), 0 0 1px 1px rgba(255, 255, 255, 0.05)',
                            background: 'linear-gradient(175deg, #0e1726 0%, #0a0f1d 40%, #050811 100%)'
                        }}
                        onClick={e => e.stopPropagation()}
                    >
                        <button
                            onClick={() => setSelectedAppDetails(null)}
                            style={{
                                position: 'absolute',
                                right: '22px',
                                top: '22px',
                                background: 'rgba(255, 255, 255, 0.08)',
                                border: '1px solid rgba(255, 255, 255, 0.15)',
                                color: 'white',
                                borderRadius: '50%',
                                width: '38px',
                                height: '38px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer'
                            }}
                        >
                            <X size={20} />
                        </button>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '20px' }}>
                            <div style={{ width: '52px', height: '52px', borderRadius: '14px', background: 'rgba(59, 130, 246, 0.2)', border: '1px solid #3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Package size={28} color="#60a5fa" />
                            </div>
                            <div>
                                <span style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', background: 'rgba(59, 130, 246, 0.2)', color: '#60a5fa', padding: '3px 8px', borderRadius: '12px' }}>
                                    {selectedAppDetails.MAIN_CATEGORY || 'Open Source Solution'}
                                </span>
                                <h2 style={{ margin: '4px 0 0', fontSize: '24px', color: '#fff' }}>{selectedAppDetails.APP_NAME}</h2>
                            </div>
                        </div>

                        <div style={{ marginBottom: '20px' }}>
                            <h4 style={{ color: '#fff', marginBottom: '8px' }}>Description</h4>
                            <p style={{ color: '#94a3b8', lineHeight: '1.6', fontSize: '14px' }}>{selectedAppDetails.DESCRIPTION || 'Enterprise-grade open-source automation tool.'}</p>
                        </div>

                        {/* Section: Real-time Application Telemetry */}
                        <div style={{ marginBottom: '24px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                                <h4 style={{ fontSize: '15px', color: '#fff', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <ShieldCheck size={16} color="#10b981" /> Application Reputation & Operational Telemetry
                                </h4>
                                <div style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    padding: '3px 10px',
                                    borderRadius: '16px',
                                    background: 'rgba(16, 185, 129, 0.1)',
                                    border: '1px solid rgba(16, 185, 129, 0.3)',
                                    fontSize: '10px',
                                    fontWeight: '700',
                                    color: '#34d399'
                                }}>
                                    <span className="live-pulse-dot" /> LIVE ENGINE TELEMETRY
                                </div>
                            </div>

                            <div className="grid" style={{
                                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                                gap: '10px'
                            }}>
                                {/* 1. Created When */}
                                <div className="glass-card telemetry-card" style={{ padding: '14px', background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '6px', fontWeight: '700' }}>
                                        <Clock size={13} color="#60a5fa" /> Created When
                                    </div>
                                    <div style={{ fontSize: '16px', fontWeight: '800', color: '#f8fafc' }}>
                                        {appReputation?.createdAtFormatted || (loadingAppReputation ? 'Loading...' : 'Recently Added')}
                                    </div>
                                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '3px' }}>
                                        {appReputation?.createdAtTime ? `Deployed at ${appReputation.createdAtTime}` : 'Active on Platform'}
                                    </div>
                                </div>

                                {/* 2. Serving Duration */}
                                <div className="glass-card telemetry-card" style={{ padding: '14px', background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '6px', fontWeight: '700' }}>
                                        <Zap size={13} color="#fbbf24" /> Serving Duration
                                    </div>
                                    <div style={{ fontSize: '16px', fontWeight: '800', color: '#fbbf24' }}>
                                        {appReputation ? (appReputation.servingDurationPrimary || `${appReputation.servingDurationDays} Days`) : (loadingAppReputation ? 'Calculating...' : 'Active Service')}
                                    </div>
                                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '3px' }}>
                                        {appReputation?.servingDurationSecondary || appReputation?.servingDurationFormatted || 'Continuous Active Service'}
                                    </div>
                                </div>

                                {/* 3. Users Used Till Now */}
                                <div className="glass-card telemetry-card" style={{ padding: '14px', background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '6px', fontWeight: '700' }}>
                                        <Users size={13} color="#a78bfa" /> Users Used
                                    </div>
                                    <div style={{ fontSize: '16px', fontWeight: '800', color: '#c084fc' }}>
                                        {appReputation ? `${appReputation.totalUsersUsed} Users` : (loadingAppReputation ? '...' : `${selectedAppDetails.CLIENT_COUNT || 1} Users`)}
                                    </div>
                                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '3px' }}>
                                        {appReputation?.totalExecutions ? `${appReputation.totalExecutions}+ Total executions` : 'Verified deployment'}
                                    </div>
                                </div>

                                {/* 4. Active Users Right Now */}
                                <div className="glass-card telemetry-card" style={{ padding: '14px', background: 'rgba(16, 185, 129, 0.06)', border: '1px solid rgba(16, 185, 129, 0.28)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#34d399', textTransform: 'uppercase', marginBottom: '6px', fontWeight: '700' }}>
                                        <Activity size={13} color="#34d399" /> Active Users
                                    </div>
                                    <div style={{ fontSize: '16px', fontWeight: '800', color: '#34d399', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <span className="live-pulse-dot" />
                                        {appReputation ? `${appReputation.activeUsersNow} Online` : '1 Online'}
                                    </div>
                                    <div style={{ fontSize: '11px', color: '#6ee7b7', marginTop: '3px' }}>
                                        Live active instances
                                    </div>
                                </div>
                            </div>
                        </div>

                        {selectedAppDetails.INSTALL_INSTRUCTIONS && (
                            <div style={{ marginBottom: '20px' }}>
                                <h4 style={{ color: '#fff', marginBottom: '8px' }}>Deployment / Setup Instructions</h4>
                                <div style={{ background: 'rgba(0,0,0,0.5)', padding: '14px', borderRadius: '8px', fontSize: '13px', color: '#cbd5e1', fontFamily: 'monospace', whiteSpace: 'pre-wrap' }}>
                                    {selectedAppDetails.INSTALL_INSTRUCTIONS}
                                </div>
                            </div>
                        )}

                        {/* Open Source App Media Sections (supports 15+ images and 5+ videos with comments) */}
                        {(() => {
                            const appMedia = getAgentMedia(selectedAppDetails, 'APP');
                            const appImages = appMedia.images || [];
                            const activeAppImg = appImages[activeImageIndex] || appImages[0] || (appMedia.image_url ? { url: appMedia.image_url, caption: '' } : null);
                            const curAppImgIdx = activeAppImg ? appImages.findIndex(img => (img.id || img.url) === (activeAppImg.id || activeAppImg.url)) : -1;

                            const appVideos = appMedia.videos || [];
                            const activeAppVid = appVideos[activeVideoIndex] || appVideos[0] || (appMedia.video_url ? { url: appMedia.video_url, caption: '' } : null);

                            return (
                                <>
                                    {/* App Interface Images */}
                                    <div style={{ marginBottom: '22px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                            <h4 style={{ color: '#fff', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <Image size={16} color="#60a5fa" /> Application Interface Preview
                                                {appImages.length > 0 && (
                                                    <span style={{ fontSize: '11px', background: 'rgba(59, 130, 246, 0.15)', color: '#93c5fd', padding: '1px 6px', borderRadius: '10px' }}>
                                                        {appImages.length}
                                                    </span>
                                                )}
                                            </h4>
                                            {isAdmin && (
                                                <div style={{ display: 'flex', gap: '6px' }}>
                                                    <button
                                                        className="glass-card"
                                                        style={{ padding: '4px 10px', fontSize: '11px', color: '#60a5fa', cursor: 'pointer' }}
                                                        onClick={() => setMediaModal({ agent: selectedAppDetails, type: 'IMAGE', targetType: 'APP' })}
                                                    >
                                                        <UploadCloud size={12} /> {appImages.length > 0 ? 'Manage Images' : 'Add Image'}
                                                    </button>
                                                    {activeAppImg && (
                                                        <button
                                                            className="glass-card"
                                                            style={{ padding: '4px 8px', fontSize: '11px', color: '#ef4444', cursor: 'pointer' }}
                                                            onClick={() => handleRemoveMedia(selectedAppDetails.ID, 'IMAGE', activeAppImg.id || activeAppImg.url)}
                                                            title="Delete this image"
                                                        >
                                                            <Trash2 size={12} />
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        {activeAppImg ? (
                                            <div>
                                                <div
                                                    style={{ position: 'relative', borderRadius: '10px', overflow: 'hidden', border: '1px solid rgba(59, 130, 246, 0.3)', cursor: 'pointer', background: '#000' }}
                                                    onClick={() => {
                                                        setPreviewMediaZoom({
                                                            url: formatMediaSrc(activeAppImg.url),
                                                            caption: activeAppImg.caption || '',
                                                            id: activeAppImg.id || activeAppImg.url,
                                                            targetId: selectedAppDetails.ID || selectedAppDetails.id,
                                                            mediaType: 'IMAGE'
                                                        });
                                                        setZoomCaptionText(activeAppImg.caption || '');
                                                        setZoomEditingCaption(false);
                                                    }}
                                                >
                                                    <img src={formatMediaSrc(activeAppImg.url)} alt="App Interface" style={{ width: '100%', maxHeight: '260px', objectFit: 'contain', background: '#050811', display: 'block' }} />
                                                    {activeAppImg.caption && (
                                                        <div style={{ position: 'absolute', top: '8px', left: '8px', right: '8px', background: 'rgba(15, 23, 42, 0.85)', padding: '6px 12px', borderRadius: '6px', fontSize: '12px', color: '#fff', border: '1px solid rgba(255,255,255,0.1)' }}>
                                                            💬 {activeAppImg.caption}
                                                        </div>
                                                    )}
                                                </div>

                                                {appImages.length > 1 && (
                                                    <div style={{ display: 'flex', gap: '6px', marginTop: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
                                                        {appImages.map((img, idx) => {
                                                            const isCur = (activeAppImg.id || activeAppImg.url) === (img.id || img.url);
                                                            return (
                                                                <div
                                                                    key={img.id || idx}
                                                                    onClick={() => setActiveImageIndex(idx)}
                                                                    style={{
                                                                        width: '60px',
                                                                        height: '42px',
                                                                        borderRadius: '6px',
                                                                        overflow: 'hidden',
                                                                        border: `2px solid ${isCur ? '#3b82f6' : 'rgba(255,255,255,0.1)'}`,
                                                                        opacity: isCur ? 1 : 0.6,
                                                                        cursor: 'pointer',
                                                                        flexShrink: 0
                                                                    }}
                                                                >
                                                                    <img src={formatMediaSrc(img.url)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                )}
                                            </div>
                                        ) : isAdmin ? (
                                            <div
                                                onClick={() => setMediaModal({ agent: selectedAppDetails, type: 'IMAGE', targetType: 'APP' })}
                                                style={{ padding: '16px', borderRadius: '10px', border: '1px dashed rgba(59, 130, 246, 0.3)', textAlign: 'center', cursor: 'pointer', fontSize: '12px', color: '#94a3b8' }}
                                            >
                                                Click to upload interface screenshots (15+ supported)
                                            </div>
                                        ) : (
                                            <div style={{ padding: '16px', borderRadius: '10px', border: '1px dashed rgba(255, 255, 255, 0.1)', textAlign: 'center', fontSize: '12px', color: '#94a3b8' }}>
                                                Application screenshot preview coming soon
                                            </div>
                                        )}
                                    </div>

                                    {/* App Demo Video */}
                                    <div style={{ marginBottom: '20px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                            <h4 style={{ color: '#fff', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <Video size={16} color="#a78bfa" /> Application Demo Video
                                                {appVideos.length > 0 && (
                                                    <span style={{ fontSize: '11px', background: 'rgba(167, 139, 250, 0.15)', color: '#c4b5fd', padding: '1px 6px', borderRadius: '10px' }}>
                                                        {appVideos.length}
                                                    </span>
                                                )}
                                            </h4>
                                            {isAdmin && (
                                                <div style={{ display: 'flex', gap: '6px' }}>
                                                    <button
                                                        className="glass-card"
                                                        style={{ padding: '4px 10px', fontSize: '11px', color: '#a78bfa', cursor: 'pointer' }}
                                                        onClick={() => setMediaModal({ agent: selectedAppDetails, type: 'VIDEO', targetType: 'APP' })}
                                                    >
                                                        <UploadCloud size={12} /> {appVideos.length > 0 ? 'Manage Videos' : 'Add Demo Video'}
                                                    </button>
                                                    {activeAppVid && (
                                                        <button
                                                            className="glass-card"
                                                            style={{ padding: '4px 8px', fontSize: '11px', color: '#ef4444', cursor: 'pointer' }}
                                                            onClick={() => handleRemoveMedia(selectedAppDetails.ID, 'VIDEO', activeAppVid.id || activeAppVid.url)}
                                                            title="Delete this video"
                                                        >
                                                            <Trash2 size={12} />
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        {activeAppVid ? (
                                            <div>
                                                {appVideos.length > 1 && (
                                                    <div style={{ display: 'flex', gap: '6px', marginBottom: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
                                                        {appVideos.map((vid, idx) => {
                                                            const isCur = (activeAppVid.id || activeAppVid.url) === (vid.id || vid.url);
                                                            return (
                                                                <button
                                                                    key={vid.id || idx}
                                                                    type="button"
                                                                    onClick={() => setActiveVideoIndex(idx)}
                                                                    style={{
                                                                        padding: '4px 10px',
                                                                        borderRadius: '6px',
                                                                        border: isCur ? '1px solid #a78bfa' : '1px solid rgba(255,255,255,0.1)',
                                                                        background: isCur ? 'rgba(167,139,250,0.2)' : 'transparent',
                                                                        color: isCur ? '#fff' : '#94a3b8',
                                                                        fontSize: '11px',
                                                                        cursor: 'pointer',
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        gap: '4px',
                                                                        whiteSpace: 'nowrap'
                                                                    }}
                                                                >
                                                                    <Play size={10} />
                                                                    {vid.caption || `Video #${idx + 1}`}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                )}

                                                <div style={{ borderRadius: '10px', overflow: 'hidden', border: '1px solid rgba(167, 139, 250, 0.3)', background: '#000' }}>
                                                    {getYouTubeEmbedUrl(activeAppVid.url) ? (
                                                        <iframe src={getYouTubeEmbedUrl(activeAppVid.url)} title="App demo video" style={{ width: '100%', height: '230px', border: 'none', display: 'block' }} allowFullScreen />
                                                    ) : (
                                                        <video key={activeAppVid.id || activeAppVid.url} controls playsInline style={{ width: '100%', maxHeight: '230px', display: 'block' }} src={formatMediaSrc(activeAppVid.url)} />
                                                    )}
                                                    {activeAppVid.caption && (
                                                        <div style={{ padding: '8px 12px', background: 'rgba(15,23,42,0.9)', fontSize: '12px', color: '#f8fafc', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                                                            🎬 {activeAppVid.caption}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ) : isAdmin ? (
                                            <div
                                                onClick={() => setMediaModal({ agent: selectedAppDetails, type: 'VIDEO', targetType: 'APP' })}
                                                style={{ padding: '16px', borderRadius: '10px', border: '1px dashed rgba(167, 139, 250, 0.3)', textAlign: 'center', cursor: 'pointer', fontSize: '12px', color: '#94a3b8' }}
                                            >
                                                Click to upload application demo videos (5+ supported)
                                            </div>
                                        ) : (
                                            <div style={{ padding: '16px', borderRadius: '10px', border: '1px dashed rgba(255, 255, 255, 0.1)', textAlign: 'center', fontSize: '12px', color: '#94a3b8' }}>
                                                Application demo walkthrough coming soon
                                            </div>
                                        )}
                                    </div>
                                </>
                            );
                        })()}

                        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '25px', paddingTop: '15px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                            {selectedAppDetails.GITHUB_LINK && (
                                <a
                                    href={selectedAppDetails.GITHUB_LINK}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="btn-primary"
                                    style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 20px', fontSize: '14px' }}
                                >
                                    <Github size={16} /> Open GitHub Repository
                                </a>
                            )}
                            {isAdmin && (
                                <>
                                    <button
                                        className="glass-card"
                                        style={{ padding: '12px 16px', fontSize: '13px', color: '#60a5fa', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                                        onClick={() => setMediaModal({ agent: selectedAppDetails, type: 'IMAGE', targetType: 'APP' })}
                                    >
                                        <Image size={15} /> {getAgentMedia(selectedAppDetails, 'APP')?.image_url ? 'Change Image' : 'Add Image'}
                                    </button>
                                    <button
                                        className="glass-card"
                                        style={{ padding: '12px 16px', fontSize: '13px', color: '#a78bfa', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                                        onClick={() => setMediaModal({ agent: selectedAppDetails, type: 'VIDEO', targetType: 'APP' })}
                                    >
                                        <Video size={15} /> {getAgentMedia(selectedAppDetails, 'APP')?.video_url ? 'Change Demo Video' : 'Add Demo Video'}
                                    </button>
                                </>
                            )}

                            <button
                                className="nav-link"
                                style={{ padding: '12px 20px', cursor: 'pointer' }}
                                onClick={() => setSelectedAppDetails(null)}
                            >
                                Close
                            </button>
                        </div>

                        {/* Open Source App Feedback & Ratings Window */}
                        <AgentFeedbackSection
                            agent={selectedAppDetails}
                            currentUserRole={userRole}
                            currentUserId={clientId}
                        />
                    </div>
                </div>
            )}

            {/* Media Upload & Manager Modal */}
            <MediaUploadModal
                isOpen={Boolean(mediaModal)}
                target={mediaModal?.agent}
                targetType={mediaModal?.targetType || 'AGENT'}
                initialMediaType={mediaModal?.type || 'IMAGE'}
                allowedMediaTypes={canManageVideos ? ALLOWED_MEDIA_TYPES_ALL : ALLOWED_MEDIA_TYPES_IMG}
                currentMedia={getAgentMedia(mediaModal?.agent, mediaModal?.targetType || 'AGENT')}
                onClose={() => setMediaModal(null)}
                onSave={handleSaveMedia}
                onRemove={canDeleteMedia ? handleRemoveMedia : undefined}
            />

            {/* Add New AI Agent Modal (For ADMIN & USER) */}
            {showAddAgentModal && (
                <div
                    className="modal-overlay"
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(5, 5, 15, 0.85)',
                        backdropFilter: 'blur(10px)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 1100,
                        padding: '20px'
                    }}
                    onClick={() => !addingAgent && setShowAddAgentModal(false)}
                >
                    <div
                        className="glass-card"
                        style={{
                            maxWidth: '680px',
                            width: '100%',
                            maxHeight: '90vh',
                            overflowY: 'auto',
                            padding: '32px',
                            position: 'relative',
                            border: '1px solid rgba(99, 102, 241, 0.4)',
                            boxShadow: '0 25px 60px rgba(0, 0, 0, 0.85)',
                            background: '#0d1322'
                        }}
                        onClick={e => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            onClick={() => !addingAgent && setShowAddAgentModal(false)}
                            style={{
                                position: 'absolute',
                                right: '20px',
                                top: '20px',
                                background: 'rgba(255, 255, 255, 0.08)',
                                border: '1px solid rgba(255, 255, 255, 0.15)',
                                color: 'white',
                                borderRadius: '50%',
                                width: '36px',
                                height: '36px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer'
                            }}
                        >
                            <X size={18} />
                        </button>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '22px' }}>
                            <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(99, 102, 241, 0.2)', border: '1px solid #6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Bot size={26} color="#818cf8" />
                            </div>
                            <div>
                                <span style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', background: 'rgba(99, 102, 241, 0.2)', color: '#a5b4fc', padding: '3px 8px', borderRadius: '12px' }}>
                                    Catalog Management
                                </span>
                                <h2 style={{ margin: '4px 0 0', fontSize: '22px', color: '#fff' }}>Add New AI Agent</h2>
                            </div>
                        </div>

                        {addAgentError && (
                            <div style={{ padding: '12px 16px', background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '10px', color: '#f87171', fontSize: '13px', marginBottom: '18px' }}>
                                {addAgentError}
                            </div>
                        )}

                        <form onSubmit={handleCreateAgent} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#cbd5e1', marginBottom: '6px' }}>
                                    Agent Name *
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Autonomous Customer Support & Billing Agent"
                                    value={newAgentForm.name}
                                    onChange={e => setNewAgentForm({ ...newAgentForm, name: e.target.value })}
                                    style={{
                                        width: '100%',
                                        padding: '11px 14px',
                                        background: 'rgba(255, 255, 255, 0.05)',
                                        border: '1px solid rgba(255, 255, 255, 0.15)',
                                        borderRadius: '8px',
                                        color: '#fff',
                                        fontSize: '14px'
                                    }}
                                />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#cbd5e1', marginBottom: '6px' }}>
                                        Registry Category (CATEGORY) *
                                    </label>
                                    <select
                                        value={newAgentForm.category}
                                        onChange={e => setNewAgentForm({ ...newAgentForm, category: e.target.value })}
                                        style={{
                                            width: '100%',
                                            padding: '11px 14px',
                                            background: '#131b2e',
                                            border: '1px solid rgba(255, 255, 255, 0.15)',
                                            borderRadius: '8px',
                                            color: '#fff',
                                            fontSize: '14px'
                                        }}
                                    >
                                        <option value="Startups">Startups</option>
                                        <option value="Pindex">Pindex</option>
                                        <option value="Bindex">Bindex</option>
                                        <option value="Cindex">Cindex</option>
                                        <option value="Hotel">Hotel</option>
                                        <option value="api">api</option>
                                        <option value="Marketing">Marketing</option>
                                        <option value="Finance">Finance</option>
                                        <option value="Operations">Operations</option>
                                    </select>
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#cbd5e1', marginBottom: '6px' }}>
                                        Bundle Filename (FILENAME)
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g. index_20261019_120000.html"
                                        value={newAgentForm.filename}
                                        onChange={e => setNewAgentForm({ ...newAgentForm, filename: e.target.value })}
                                        style={{
                                            width: '100%',
                                            padding: '11px 14px',
                                            background: 'rgba(255, 255, 255, 0.05)',
                                            border: '1px solid rgba(255, 255, 255, 0.15)',
                                            borderRadius: '8px',
                                            color: '#fff',
                                            fontSize: '14px'
                                        }}
                                    />
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '14px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#cbd5e1', marginBottom: '6px' }}>
                                        Public Hosted Launch URL (PUBLIC_URL)
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="https://myblocks.in:11300/agents/1677/Cindex/index.html or /agents/..."
                                        value={newAgentForm.public_url}
                                        onChange={e => setNewAgentForm({ ...newAgentForm, public_url: e.target.value })}
                                        style={{
                                            width: '100%',
                                            padding: '11px 14px',
                                            background: 'rgba(255, 255, 255, 0.05)',
                                            border: '1px solid rgba(255, 255, 255, 0.15)',
                                            borderRadius: '8px',
                                            color: '#fff',
                                            fontSize: '14px'
                                        }}
                                    />
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#cbd5e1', marginBottom: '6px' }}>
                                        File Size (FILE_SIZE_KB)
                                    </label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        placeholder="KB"
                                        value={newAgentForm.file_size_kb}
                                        onChange={e => setNewAgentForm({ ...newAgentForm, file_size_kb: e.target.value })}
                                        style={{
                                            width: '100%',
                                            padding: '11px 14px',
                                            background: 'rgba(255, 255, 255, 0.05)',
                                            border: '1px solid rgba(255, 255, 255, 0.15)',
                                            borderRadius: '8px',
                                            color: '#fff',
                                            fontSize: '14px'
                                        }}
                                    />
                                </div>
                            </div>

                            {/* AGENT_MASTER_REGISTRY Booleans: HAS_BACKEND, IS_PUBLIC, VERIFIED */}
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', background: 'rgba(255, 255, 255, 0.03)', padding: '14px', borderRadius: '10px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', color: '#e2e8f0' }}>
                                    <input
                                        type="checkbox"
                                        checked={Boolean(newAgentForm.has_backend)}
                                        onChange={e => setNewAgentForm({ ...newAgentForm, has_backend: e.target.checked })}
                                        style={{ accentColor: '#8b5cf6', width: '16px', height: '16px' }}
                                    />
                                    <span>Has Backend API</span>
                                </label>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', color: '#e2e8f0' }}>
                                    <input
                                        type="checkbox"
                                        checked={Boolean(newAgentForm.is_public)}
                                        onChange={e => setNewAgentForm({ ...newAgentForm, is_public: e.target.checked })}
                                        style={{ accentColor: '#10b981', width: '16px', height: '16px' }}
                                    />
                                    <span>Public Access</span>
                                </label>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', color: '#e2e8f0' }}>
                                    <input
                                        type="checkbox"
                                        checked={Boolean(newAgentForm.verified)}
                                        onChange={e => setNewAgentForm({ ...newAgentForm, verified: e.target.checked, qa_status: e.target.checked })}
                                        style={{ accentColor: '#3b82f6', width: '16px', height: '16px' }}
                                    />
                                    <span>Verified (QA Done)</span>
                                </label>
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#cbd5e1', marginBottom: '6px' }}>
                                    Functionality & Business Capabilities *
                                </label>
                                <textarea
                                    required
                                    rows={4}
                                    placeholder="Explain what business problems this agent solves, triggers, integrations, and outputs..."
                                    value={newAgentForm.description}
                                    onChange={e => setNewAgentForm({ ...newAgentForm, description: e.target.value })}
                                    style={{
                                        width: '100%',
                                        padding: '11px 14px',
                                        background: 'rgba(255, 255, 255, 0.05)',
                                        border: '1px solid rgba(255, 255, 255, 0.15)',
                                        borderRadius: '8px',
                                        color: '#fff',
                                        fontSize: '14px',
                                        resize: 'vertical'
                                    }}
                                />
                            </div>

                            {/* Initial Agent Image Attachment */}
                            <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '16px', borderRadius: '10px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#cbd5e1', marginBottom: '8px' }}>
                                    Initial Interface Image (Optional)
                                </label>
                                <div style={{ display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap' }}>
                                    <label
                                        style={{
                                            padding: '9px 16px',
                                            background: 'rgba(99, 102, 241, 0.15)',
                                            border: '1px solid rgba(99, 102, 241, 0.35)',
                                            borderRadius: '8px',
                                            color: '#a5b4fc',
                                            fontSize: '13px',
                                            cursor: 'pointer',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '7px'
                                        }}
                                    >
                                        <UploadCloud size={16} /> Choose Image File
                                        <input
                                            type="file"
                                            accept="image/*"
                                            style={{ display: 'none' }}
                                            onChange={e => {
                                                const file = e.target.files[0]
                                                if (file) {
                                                    setNewAgentImageFile(file)
                                                    setNewAgentImagePreview(URL.createObjectURL(file))
                                                }
                                            }}
                                        />
                                    </label>
                                    <span style={{ fontSize: '12px', color: '#64748b' }}>or paste URL:</span>
                                    <input
                                        type="url"
                                        placeholder="https://images.unsplash.com/..."
                                        value={newAgentForm.imageUrl}
                                        onChange={e => {
                                            setNewAgentForm({ ...newAgentForm, imageUrl: e.target.value })
                                            if (e.target.value) {
                                                setNewAgentImagePreview(e.target.value)
                                            }
                                        }}
                                        style={{
                                            flex: '1 1 200px',
                                            padding: '9px 12px',
                                            background: 'rgba(255, 255, 255, 0.05)',
                                            border: '1px solid rgba(255, 255, 255, 0.15)',
                                            borderRadius: '8px',
                                            color: '#fff',
                                            fontSize: '13px'
                                        }}
                                    />
                                </div>
                                {newAgentImagePreview && (
                                    <div style={{ marginTop: '12px', position: 'relative', display: 'inline-block' }}>
                                        <img
                                            src={newAgentImagePreview}
                                            alt="Preview"
                                            style={{ width: '120px', height: '80px', objectFit: 'cover', borderRadius: '8px', border: '1px solid rgba(99, 102, 241, 0.4)' }}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setNewAgentImageFile(null)
                                                setNewAgentImagePreview(null)
                                                setNewAgentForm({ ...newAgentForm, imageUrl: '' })
                                            }}
                                            style={{
                                                position: 'absolute',
                                                top: '-6px',
                                                right: '-6px',
                                                background: '#ef4444',
                                                color: '#fff',
                                                border: 'none',
                                                borderRadius: '50%',
                                                width: '20px',
                                                height: '20px',
                                                fontSize: '11px',
                                                cursor: 'pointer'
                                            }}
                                        >
                                            ✕
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* QA Test Status Toggle Option */}
                            <div style={{
                                background: newAgentForm.qa_status
                                    ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.12) 0%, rgba(5, 150, 105, 0.05) 100%)'
                                    : 'rgba(255, 255, 255, 0.02)',
                                padding: '16px 18px',
                                borderRadius: '12px',
                                border: newAgentForm.qa_status
                                    ? '1px solid rgba(16, 185, 129, 0.4)'
                                    : '1px solid rgba(255, 255, 255, 0.1)',
                                transition: 'all 0.25s ease'
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                                            <span style={{ fontSize: '14px', fontWeight: '700', color: '#fff' }}>
                                                Quality Analysis (QA) Test Status
                                            </span>
                                            <span style={{
                                                fontSize: '11px',
                                                fontWeight: '800',
                                                padding: '2px 9px',
                                                borderRadius: '12px',
                                                background: newAgentForm.qa_status ? 'rgba(16, 185, 129, 0.2)' : 'rgba(245, 158, 11, 0.15)',
                                                color: newAgentForm.qa_status ? '#34d399' : '#fbbf24',
                                                border: newAgentForm.qa_status ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid rgba(245, 158, 11, 0.35)'
                                            }}>
                                                {newAgentForm.qa_status ? '✓ QA TEST: DONE' : '⏳ QA TEST: NOT DONE'}
                                            </span>
                                        </div>
                                        <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8', lineHeight: '1.4' }}>
                                            {newAgentForm.qa_status
                                                ? 'Quality Analysis test is verified and done for this uploading application.'
                                                : 'Quality Analysis test is not done yet. Leave off if pending testing.'}
                                        </p>
                                    </div>

                                    {/* QA Status Toggle Switch */}
                                    <label style={{ position: 'relative', display: 'inline-block', width: '52px', height: '28px', cursor: 'pointer', flexShrink: 0 }}>
                                        <input
                                            type="checkbox"
                                            checked={newAgentForm.qa_status}
                                            onChange={e => setNewAgentForm({ ...newAgentForm, qa_status: e.target.checked })}
                                            style={{ opacity: 0, width: 0, height: 0 }}
                                        />
                                        <span style={{
                                            position: 'absolute',
                                            cursor: 'pointer',
                                            top: 0,
                                            left: 0,
                                            right: 0,
                                            bottom: 0,
                                            backgroundColor: newAgentForm.qa_status ? '#10b981' : '#334155',
                                            transition: '0.3s',
                                            borderRadius: '28px',
                                            boxShadow: newAgentForm.qa_status ? '0 0 12px rgba(16, 185, 129, 0.5)' : 'none'
                                        }}>
                                            <span style={{
                                                position: 'absolute',
                                                content: '""',
                                                height: '20px',
                                                width: '20px',
                                                left: newAgentForm.qa_status ? '26px' : '4px',
                                                bottom: '4px',
                                                backgroundColor: 'white',
                                                transition: '0.3s',
                                                borderRadius: '50%'
                                            }} />
                                        </span>
                                    </label>
                                </div>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
                                <button
                                    type="button"
                                    className="nav-link"
                                    disabled={addingAgent}
                                    onClick={() => setShowAddAgentModal(false)}
                                    style={{ padding: '11px 20px', background: 'transparent', border: '1px solid rgba(255,255,255,0.15)', cursor: 'pointer' }}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="btn-primary"
                                    disabled={addingAgent}
                                    style={{ padding: '11px 24px', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}
                                >
                                    {addingAgent ? (
                                        <>Adding Agent...</>
                                    ) : (
                                        <>
                                            <Plus size={16} /> Create AI Agent
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Lightbox Expanded Media Modal (Images & Videos) */}
            {previewMediaZoom && (
                <div
                    className="modal-overlay"
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(2, 6, 23, 0.94)',
                        backdropFilter: 'blur(16px)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 1200,
                        padding: '24px 70px',
                        userSelect: 'none'
                    }}
                    onClick={() => {
                        setPreviewMediaZoom(null);
                        setZoomEditingCaption(false);
                    }}
                >
                    {/* Left Side Navigation Button (strictly visible only when expanded) */}
                    {previewMediaZoom.items && previewMediaZoom.items.length > 1 && (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                handleNavigateExpandedMedia('prev');
                            }}
                            style={{
                                position: 'fixed',
                                left: '24px',
                                top: '50%',
                                transform: 'translateY(-50%)',
                                width: '52px',
                                height: '52px',
                                borderRadius: '50%',
                                background: 'rgba(15, 23, 42, 0.85)',
                                backdropFilter: 'blur(12px)',
                                border: '1.5px solid rgba(255, 255, 255, 0.22)',
                                color: '#ffffff',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                zIndex: 1250,
                                boxShadow: '0 10px 30px rgba(0, 0, 0, 0.75)',
                                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.background = 'rgba(59, 130, 246, 0.45)';
                                e.currentTarget.style.borderColor = '#60a5fa';
                                e.currentTarget.style.transform = 'translateY(-50%) scale(1.1)';
                                e.currentTarget.style.boxShadow = '0 0 24px rgba(59, 130, 246, 0.6)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.background = 'rgba(15, 23, 42, 0.85)';
                                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.22)';
                                e.currentTarget.style.transform = 'translateY(-50%) scale(1)';
                                e.currentTarget.style.boxShadow = '0 10px 30px rgba(0, 0, 0, 0.75)';
                            }}
                            title="Previous Media (Left Arrow ←)"
                            aria-label="Previous Media"
                        >
                            <ChevronLeft size={28} />
                        </button>
                    )}

                    {/* Right Side Navigation Button (strictly visible only when expanded) */}
                    {previewMediaZoom.items && previewMediaZoom.items.length > 1 && (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                handleNavigateExpandedMedia('next');
                            }}
                            style={{
                                position: 'fixed',
                                right: '24px',
                                top: '50%',
                                transform: 'translateY(-50%)',
                                width: '52px',
                                height: '52px',
                                borderRadius: '50%',
                                background: 'rgba(15, 23, 42, 0.85)',
                                backdropFilter: 'blur(12px)',
                                border: '1.5px solid rgba(255, 255, 255, 0.22)',
                                color: '#ffffff',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                zIndex: 1250,
                                boxShadow: '0 10px 30px rgba(0, 0, 0, 0.75)',
                                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.background = 'rgba(59, 130, 246, 0.45)';
                                e.currentTarget.style.borderColor = '#60a5fa';
                                e.currentTarget.style.transform = 'translateY(-50%) scale(1.1)';
                                e.currentTarget.style.boxShadow = '0 0 24px rgba(59, 130, 246, 0.6)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.background = 'rgba(15, 23, 42, 0.85)';
                                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.22)';
                                e.currentTarget.style.transform = 'translateY(-50%) scale(1)';
                                e.currentTarget.style.boxShadow = '0 10px 30px rgba(0, 0, 0, 0.75)';
                            }}
                            title="Next Media (Right Arrow →)"
                            aria-label="Next Media"
                        >
                            <ChevronRight size={28} />
                        </button>
                    )}

                    {/* Expanded Media Main Container */}
                    <div
                        style={{
                            position: 'relative',
                            maxWidth: '92vw',
                            maxHeight: '94vh',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            width: '100%'
                        }}
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Top Header Bar */}
                        <div style={{
                            width: '100%',
                            maxWidth: '1080px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginBottom: '12px',
                            padding: '0 4px'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <span style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    background: previewMediaZoom.mediaType === 'VIDEO' ? 'rgba(167, 139, 250, 0.2)' : 'rgba(59, 130, 246, 0.2)',
                                    border: `1px solid ${previewMediaZoom.mediaType === 'VIDEO' ? 'rgba(167, 139, 250, 0.4)' : 'rgba(59, 130, 246, 0.4)'}`,
                                    color: previewMediaZoom.mediaType === 'VIDEO' ? '#c4b5fd' : '#93c5fd',
                                    padding: '4px 12px',
                                    borderRadius: '20px',
                                    fontSize: '12px',
                                    fontWeight: '700'
                                }}>
                                    {previewMediaZoom.mediaType === 'VIDEO' ? (
                                        <>
                                            <Video size={13} /> Demo Video {(previewMediaZoom.currentIndex ?? 0) + 1} of {previewMediaZoom.items?.length || 1}
                                        </>
                                    ) : (
                                        <>
                                            <Image size={13} /> Screenshot {(previewMediaZoom.currentIndex ?? 0) + 1} of {previewMediaZoom.items?.length || 1}
                                        </>
                                    )}
                                </span>
                                {previewMediaZoom.items && previewMediaZoom.items.length > 1 && (
                                    <span style={{ fontSize: '12px', color: '#64748b', display: 'none', md: 'inline' }}>
                                        ← / → to switch • Esc to close
                                    </span>
                                )}
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    setPreviewMediaZoom(null);
                                    setZoomEditingCaption(false);
                                }}
                                style={{
                                    background: 'rgba(30, 41, 59, 0.85)',
                                    border: '1px solid rgba(255, 255, 255, 0.2)',
                                    color: 'white',
                                    borderRadius: '50%',
                                    width: '36px',
                                    height: '36px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s ease',
                                    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.5)'
                                }}
                                onMouseEnter={e => {
                                    e.currentTarget.style.background = 'rgba(239, 68, 68, 0.35)';
                                    e.currentTarget.style.borderColor = '#ef4444';
                                }}
                                onMouseLeave={e => {
                                    e.currentTarget.style.background = 'rgba(30, 41, 59, 0.85)';
                                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
                                }}
                                title="Close preview (Esc)"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Media Display Area: Video or Image */}
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            maxWidth: '100%',
                            maxHeight: '68vh',
                            position: 'relative'
                        }}>
                            {previewMediaZoom.mediaType === 'VIDEO' ? (
                                getYouTubeEmbedUrl(previewMediaZoom.rawUrl || previewMediaZoom.url) ? (
                                    <div style={{
                                        width: '82vw',
                                        maxWidth: '1020px',
                                        height: '62vh',
                                        maxHeight: '580px',
                                        borderRadius: '14px',
                                        overflow: 'hidden',
                                        border: '1px solid rgba(167, 139, 250, 0.35)',
                                        boxShadow: '0 25px 60px rgba(0,0,0,0.9)',
                                        background: '#000'
                                    }}>
                                        <iframe
                                            key={previewMediaZoom.url}
                                            src={getYouTubeEmbedUrl(previewMediaZoom.rawUrl || previewMediaZoom.url)}
                                            title="Expanded Video Preview"
                                            style={{ width: '100%', height: '100%', border: 'none' }}
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                            allowFullScreen
                                        />
                                    </div>
                                ) : (
                                    <video
                                        key={previewMediaZoom.url}
                                        controls
                                        autoPlay
                                        playsInline
                                        src={previewMediaZoom.url}
                                        style={{
                                            maxWidth: '85vw',
                                            maxHeight: '64vh',
                                            borderRadius: '14px',
                                            border: '1px solid rgba(167, 139, 250, 0.35)',
                                            boxShadow: '0 25px 60px rgba(0,0,0,0.9)',
                                            background: '#000',
                                            display: 'block'
                                        }}
                                    >
                                        Your browser does not support the video tag.
                                    </video>
                                )
                            ) : (
                                <img
                                    src={typeof previewMediaZoom === 'string' ? previewMediaZoom : previewMediaZoom.url}
                                    alt="Expanded Screen Preview"
                                    style={{
                                        maxWidth: '85vw',
                                        maxHeight: '64vh',
                                        objectFit: 'contain',
                                        borderRadius: '14px',
                                        border: '1px solid rgba(255,255,255,0.18)',
                                        boxShadow: '0 25px 60px rgba(0,0,0,0.9)',
                                        display: 'block',
                                        margin: '0 auto'
                                    }}
                                />
                            )}
                        </div>

                        {/* Bottom Thumbnail Navigator Strip (if more than 1 item) */}
                        {previewMediaZoom.items && previewMediaZoom.items.length > 1 && (
                            <div style={{
                                display: 'flex',
                                gap: '8px',
                                marginTop: '12px',
                                overflowX: 'auto',
                                maxWidth: '85vw',
                                padding: '4px 6px',
                                alignItems: 'center'
                            }}>
                                {previewMediaZoom.items.map((mItem, mIdx) => {
                                    const isSelected = mIdx === previewMediaZoom.currentIndex;
                                    const isVid = mItem.mediaType === 'VIDEO' || mItem.url?.includes('youtu') || mItem.url?.endsWith('.mp4');
                                    return (
                                        <div
                                            key={mItem.id || mIdx}
                                            onClick={() => {
                                                const effectiveType = mItem.mediaType || (mItem.url?.includes('youtu') || mItem.url?.endsWith('.mp4') ? 'VIDEO' : 'IMAGE');
                                                setPreviewMediaZoom({
                                                    ...previewMediaZoom,
                                                    url: formatMediaSrc(mItem.url),
                                                    rawUrl: mItem.url,
                                                    caption: mItem.caption || '',
                                                    id: mItem.id || mItem.url,
                                                    mediaType: effectiveType,
                                                    currentIndex: mIdx
                                                });
                                                setZoomCaptionText(mItem.caption || '');
                                                setZoomEditingCaption(false);
                                                if (effectiveType === 'IMAGE') {
                                                    setActiveImageIndex(mItem.typeIndex !== undefined ? mItem.typeIndex : mIdx);
                                                } else {
                                                    setActiveVideoIndex(mItem.typeIndex !== undefined ? mItem.typeIndex : mIdx);
                                                }
                                            }}
                                            style={{
                                                width: '64px',
                                                height: '44px',
                                                borderRadius: '7px',
                                                overflow: 'hidden',
                                                border: `2px solid ${isSelected ? '#3b82f6' : 'rgba(255, 255, 255, 0.18)'}`,
                                                opacity: isSelected ? 1 : 0.5,
                                                transform: isSelected ? 'scale(1.08)' : 'scale(1)',
                                                transition: 'all 0.2s ease',
                                                cursor: 'pointer',
                                                flexShrink: 0,
                                                position: 'relative',
                                                background: '#090d16',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center'
                                            }}
                                            title={mItem.caption || `${isVid ? 'Video' : 'Image'} #${mIdx + 1}`}
                                        >
                                            {isVid ? (
                                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                                                    <Play size={14} color="#a78bfa" fill="#a78bfa" />
                                                    <span style={{ fontSize: '9px', color: '#c4b5fd', marginTop: '2px', fontWeight: '700' }}>VID</span>
                                                </div>
                                            ) : (
                                                <img src={formatMediaSrc(mItem.url)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            )}
                                            <span style={{
                                                position: 'absolute',
                                                bottom: '1px',
                                                right: '2px',
                                                background: 'rgba(0,0,0,0.75)',
                                                fontSize: '8px',
                                                padding: '1px 3px',
                                                borderRadius: '3px',
                                                color: '#fff',
                                                fontWeight: '600'
                                            }}>
                                                {mIdx + 1}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* Comment or Description Bar */}
                        {(previewMediaZoom?.caption || canAddOrChangeImage) && (
                            <div
                                style={{
                                    marginTop: '12px',
                                    width: '100%',
                                    maxWidth: '680px',
                                    background: 'rgba(15, 23, 42, 0.95)',
                                    backdropFilter: 'blur(12px)',
                                    border: '1px solid rgba(255, 255, 255, 0.16)',
                                    borderRadius: '12px',
                                    padding: '10px 16px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: '12px',
                                    boxShadow: '0 10px 30px rgba(0,0,0,0.6)'
                                }}
                            >
                                {zoomEditingCaption ? (
                                    <>
                                        <input
                                            type="text"
                                            value={zoomCaptionText}
                                            onChange={(e) => setZoomCaptionText(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') handleSaveZoomCaption();
                                                if (e.key === 'Escape') setZoomEditingCaption(false);
                                            }}
                                            placeholder="Write a comment or description for this media..."
                                            autoFocus
                                            style={{
                                                flex: 1,
                                                background: 'rgba(0, 0, 0, 0.45)',
                                                border: '1px solid #3b82f6',
                                                borderRadius: '8px',
                                                padding: '8px 12px',
                                                color: '#ffffff',
                                                fontSize: '13px',
                                                outline: 'none'
                                            }}
                                        />
                                        <button
                                            onClick={handleSaveZoomCaption}
                                            disabled={savingZoomCaption}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '5px',
                                                background: '#3b82f6',
                                                border: '1px solid #60a5fa',
                                                color: '#ffffff',
                                                borderRadius: '8px',
                                                padding: '8px 14px',
                                                fontSize: '12px',
                                                fontWeight: '600',
                                                cursor: savingZoomCaption ? 'not-allowed' : 'pointer',
                                                flexShrink: 0,
                                                boxShadow: '0 2px 10px rgba(59,130,246,0.4)',
                                                transition: 'all 0.15s ease'
                                            }}
                                            title="Save description"
                                        >
                                            <Check size={14} /> {savingZoomCaption ? 'Saving...' : 'Save'}
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                                            <span style={{ fontSize: '15px', flexShrink: 0 }}>💬</span>
                                            {previewMediaZoom?.caption ? (
                                                <span style={{ fontSize: '13px', color: '#f1f5f9', fontWeight: '500', wordBreak: 'break-word', lineHeight: '1.4' }}>
                                                    {previewMediaZoom.caption}
                                                </span>
                                            ) : (
                                                <span style={{ fontSize: '13px', color: '#94a3b8', fontStyle: 'italic' }}>
                                                    No comment or description added yet.
                                                </span>
                                            )}
                                        </div>
                                        {canAddOrChangeImage && (
                                            <button
                                                onClick={() => {
                                                    setZoomCaptionText(previewMediaZoom?.caption || '');
                                                    setZoomEditingCaption(true);
                                                }}
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '5px',
                                                    background: 'rgba(59, 130, 246, 0.15)',
                                                    border: '1px solid rgba(59, 130, 246, 0.35)',
                                                    color: '#93c5fd',
                                                    borderRadius: '8px',
                                                    padding: '6px 12px',
                                                    fontSize: '12px',
                                                    fontWeight: '600',
                                                    cursor: 'pointer',
                                                    flexShrink: 0,
                                                    transition: 'all 0.15s ease'
                                                }}
                                                title="Edit comment / description"
                                            >
                                                <Edit3 size={13} /> Edit
                                            </button>
                                        )}
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}

export default Marketplace
