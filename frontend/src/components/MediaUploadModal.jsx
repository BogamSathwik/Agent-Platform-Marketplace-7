import React, { useState, useRef, useEffect } from 'react';
import { X, UploadCloud, Link as LinkIcon, Image, Video, CheckCircle, Trash2, AlertCircle, Edit3, Plus, Maximize2, Check } from 'lucide-react';
import API_BASE_URL from '../config/api';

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

const MediaUploadModal = ({
    isOpen,
    target,
    targetType = 'AGENT',
    initialMediaType = 'IMAGE',
    allowedMediaTypes = ['IMAGE', 'VIDEO'],
    currentMedia = {},
    onClose,
    onSave,
    onRemove
}) => {
    if (!isOpen || !target) return null;

    const initialType = allowedMediaTypes.includes(initialMediaType) ? initialMediaType : (allowedMediaTypes[0] || 'IMAGE');
    const [mediaType, setMediaType] = useState(initialType);
    const [activeSubTab, setActiveSubTab] = useState('ADD'); // 'ADD' | 'MANAGE'
    const [inputMode, setInputMode] = useState('FILE'); // 'FILE' | 'URL'
    
    // Staged files for batch upload, separated by mediaType so switching tabs or re-rendering never wipes user work!
    const [stagedImages, setStagedImages] = useState([]); // [{ file, preview, caption }]
    const [stagedVideos, setStagedVideos] = useState([]); // [{ file, preview, caption }]
    const stagedFiles = mediaType === 'IMAGE' ? stagedImages : stagedVideos;

    const [urlInput, setUrlInput] = useState('');
    const [urlCaption, setUrlCaption] = useState('');

    // Editing comments on existing media
    const [editingCommentId, setEditingCommentId] = useState(null);
    const [editingCommentText, setEditingCommentText] = useState('');

    const [isSaving, setIsSaving] = useState(false);
    const [dragActive, setDragActive] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [successMsg, setSuccessMsg] = useState('');

    const fileInputRef = useRef(null);
    const prevOpenRef = useRef(false);
    const prevTargetIdRef = useRef(null);

    const targetId = targetType === 'AGENT' ? (target.AIA_AGENT_ID || target.id) : (target.ID || target.id);
    const targetName = target.AIA_AGENT_NAME || target.APP_NAME || 'Application';

    // Normalize current media items
    const currentImages = Array.isArray(currentMedia?.images) && currentMedia.images.length > 0
        ? currentMedia.images
        : (currentMedia?.image_url ? [{ id: 'legacy-img-1', url: currentMedia.image_url, caption: currentMedia.image_caption || '' }] : []);

    const currentVideos = Array.isArray(currentMedia?.videos) && currentMedia.videos.length > 0
        ? currentMedia.videos
        : (currentMedia?.video_url ? [{ id: 'legacy-vid-1', url: currentMedia.video_url, caption: currentMedia.video_caption || '' }] : []);

    const activeExistingList = mediaType === 'IMAGE' ? currentImages : currentVideos;

    // Reset ONLY when modal actually transitions to OPEN or switches to a DIFFERENT target
    useEffect(() => {
        const justOpened = isOpen && !prevOpenRef.current;
        const targetChanged = isOpen && targetId !== prevTargetIdRef.current;

        if (justOpened || targetChanged) {
            const types = allowedMediaTypes || ['IMAGE', 'VIDEO'];
            const validType = types.includes(initialMediaType) ? initialMediaType : (types[0] || 'IMAGE');
            setMediaType(validType);
            setStagedImages([]);
            setStagedVideos([]);
            setUrlInput('');
            setUrlCaption('');
            setErrorMsg('');
            setSuccessMsg('');
            setActiveSubTab('ADD');
            setEditingCommentId(null);
        }

        prevOpenRef.current = isOpen;
        prevTargetIdRef.current = targetId;
    }, [isOpen, targetId, initialMediaType]);

    const handleFilesAdded = (filesList) => {
        if (!filesList || filesList.length === 0) return;
        const validFiles = [];
        let hasInvalid = false;

        Array.from(filesList).forEach((file) => {
            if (mediaType === 'IMAGE') {
                if (!file.type.startsWith('image/')) {
                    hasInvalid = true;
                    return;
                }
            } else {
                if (!file.type.startsWith('video/') && !file.name.match(/\.(mp4|webm|mov|ogg|mkv)$/i)) {
                    hasInvalid = true;
                    return;
                }
            }

            const previewUrl = URL.createObjectURL(file);
            validFiles.push({
                file,
                preview: previewUrl,
                caption: ''
            });
        });

        if (hasInvalid) {
            setErrorMsg(`Some files were skipped because they do not match ${mediaType === 'IMAGE' ? 'image' : 'video'} format.`);
        } else {
            setErrorMsg('');
        }

        if (mediaType === 'IMAGE') {
            setStagedImages(prev => [...prev, ...validFiles]);
        } else {
            setStagedVideos(prev => [...prev, ...validFiles]);
        }
    };

    const handleFileCaptionChange = (index, newCaption) => {
        if (mediaType === 'IMAGE') {
            setStagedImages(prev => {
                const next = [...prev];
                next[index] = { ...next[index], caption: newCaption };
                return next;
            });
        } else {
            setStagedVideos(prev => {
                const next = [...prev];
                next[index] = { ...next[index], caption: newCaption };
                return next;
            });
        }
    };

    const handleRemoveStagedFile = (index) => {
        if (mediaType === 'IMAGE') {
            setStagedImages(prev => prev.filter((_, i) => i !== index));
        } else {
            setStagedVideos(prev => prev.filter((_, i) => i !== index));
        }
    };

    const handleClearAllStaged = () => {
        if (mediaType === 'IMAGE') {
            setStagedImages([]);
        } else {
            setStagedVideos([]);
        }
    };

    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleFilesAdded(e.dataTransfer.files);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        setSuccessMsg('');
        setIsSaving(true);

        try {
            if (inputMode === 'FILE') {
                if (stagedFiles.length === 0) {
                    setErrorMsg(`Please select at least one ${mediaType === 'IMAGE' ? 'image' : 'video'} to upload.`);
                    setIsSaving(false);
                    return;
                }
                await onSave(targetId, mediaType, { files: stagedFiles });
                setSuccessMsg(`Successfully uploaded ${stagedFiles.length} ${mediaType === 'IMAGE' ? 'image(s)' : 'video(s)'}!`);
                if (mediaType === 'IMAGE') {
                    setStagedImages([]);
                } else {
                    setStagedVideos([]);
                }
                setActiveSubTab('MANAGE');
            } else {
                if (!urlInput.trim()) {
                    setErrorMsg('Please enter a valid media URL');
                    setIsSaving(false);
                    return;
                }
                await onSave(targetId, mediaType, { url: urlInput.trim(), caption: urlCaption.trim() });
                setSuccessMsg('Successfully saved media URL!');
                setUrlInput('');
                setUrlCaption('');
                setActiveSubTab('MANAGE');
            }
        } catch (err) {
            setErrorMsg(err.message || 'Failed to save media. Please try again.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleSaveCommentEdit = async (item) => {
        setIsSaving(true);
        setErrorMsg('');
        try {
            await onSave(targetId, mediaType, {
                action: 'UPDATE_CAPTION',
                mediaId: item.id || item.url,
                caption: editingCommentText.trim()
            });
            setEditingCommentId(null);
            setSuccessMsg('Comment updated successfully!');
        } catch (err) {
            setErrorMsg(err.message || 'Failed to update comment');
        } finally {
            setIsSaving(false);
        }
    };

    const handleDeleteExisting = async (item) => {
        if (!window.confirm(`Are you sure you want to remove this ${mediaType.toLowerCase()}?`)) return;
        setIsSaving(true);
        setErrorMsg('');
        try {
            if (onRemove) {
                await onRemove(targetId, mediaType, item.id || item.url);
                setSuccessMsg('Media item removed.');
            }
        } catch (err) {
            setErrorMsg(err.message || 'Failed to delete media');
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div
            className="modal-overlay"
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(5, 7, 18, 0.88)',
                backdropFilter: 'blur(12px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1100,
                padding: '16px'
            }}
            onClick={onClose}
        >
            <div
                className="glass-card"
                style={{
                    maxWidth: '720px',
                    width: '100%',
                    maxHeight: '92vh',
                    overflowY: 'auto',
                    padding: '28px',
                    position: 'relative',
                    border: '1px solid rgba(139, 92, 246, 0.4)',
                    boxShadow: '0 25px 60px rgba(0, 0, 0, 0.9)',
                    background: '#0d1322'
                }}
                onClick={e => e.stopPropagation()}
            >
                {/* Close Button */}
                <button
                    onClick={onClose}
                    style={{
                        position: 'absolute',
                        right: '18px',
                        top: '18px',
                        background: 'rgba(255, 255, 255, 0.08)',
                        border: '1px solid rgba(255, 255, 255, 0.15)',
                        color: 'white',
                        borderRadius: '50%',
                        width: '34px',
                        height: '34px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        transition: 'background 0.2s'
                    }}
                >
                    <X size={18} />
                </button>

                {/* Modal Title */}
                <div style={{ marginBottom: '20px', paddingRight: '40px' }}>
                    <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--primary)', fontWeight: '700', marginBottom: '4px' }}>
                        Media Gallery Manager
                    </div>
                    <h2 style={{ margin: 0, fontSize: '20px', color: '#fff', fontWeight: '700' }}>
                        Manage Media & Walkthroughs for {targetName}
                    </h2>
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>
                        Add multiple images (15+) and multiple demo videos (5+) with optional comments and descriptions for each.
                    </div>
                </div>

                {/* Media Type Tabs (Interface Images vs Demo Videos) */}
                {allowedMediaTypes.includes('VIDEO') ? (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '18px', background: 'rgba(255,255,255,0.04)', padding: '4px', borderRadius: '12px' }}>
                        <button
                            type="button"
                            onClick={() => setMediaType('IMAGE')}
                            style={{
                                padding: '10px',
                                borderRadius: '9px',
                                border: 'none',
                                background: mediaType === 'IMAGE' ? 'linear-gradient(135deg, #3b82f6, #6366f1)' : 'transparent',
                                color: mediaType === 'IMAGE' ? '#fff' : '#94a3b8',
                                fontWeight: '600',
                                fontSize: '13px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease'
                            }}
                        >
                            <Image size={16} /> Interface Images ({currentImages.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setMediaType('VIDEO')}
                            style={{
                                padding: '10px',
                                borderRadius: '9px',
                                border: 'none',
                                background: mediaType === 'VIDEO' ? 'linear-gradient(135deg, #8b5cf6, #ec4899)' : 'transparent',
                                color: mediaType === 'VIDEO' ? '#fff' : '#94a3b8',
                                fontWeight: '600',
                                fontSize: '13px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease'
                            }}
                        >
                            <Video size={16} /> Demo Videos ({currentVideos.length})
                        </button>
                    </div>
                ) : (
                    <div style={{ marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.25)', padding: '8px 14px', borderRadius: '10px', fontSize: '12px', color: '#93c5fd' }}>
                        <Image size={16} color="#60a5fa" />
                        <span><strong>Interface Images ({currentImages.length}):</strong> Upload multiple screenshots showcasing your application.</span>
                    </div>
                )}

                {/* Sub-Tabs: Add New vs Manage Existing */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: '10px' }}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                            type="button"
                            onClick={() => setActiveSubTab('ADD')}
                            style={{
                                padding: '6px 14px',
                                borderRadius: '8px',
                                fontSize: '13px',
                                fontWeight: '600',
                                cursor: 'pointer',
                                background: activeSubTab === 'ADD' ? 'rgba(99, 102, 241, 0.2)' : 'transparent',
                                border: activeSubTab === 'ADD' ? '1px solid rgba(99, 102, 241, 0.5)' : '1px solid transparent',
                                color: activeSubTab === 'ADD' ? '#a5b4fc' : '#94a3b8',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px'
                            }}
                        >
                            <Plus size={14} /> Add New {mediaType === 'IMAGE' ? 'Images' : 'Videos'}
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveSubTab('MANAGE')}
                            style={{
                                padding: '6px 14px',
                                borderRadius: '8px',
                                fontSize: '13px',
                                fontWeight: '600',
                                cursor: 'pointer',
                                background: activeSubTab === 'MANAGE' ? 'rgba(99, 102, 241, 0.2)' : 'transparent',
                                border: activeSubTab === 'MANAGE' ? '1px solid rgba(99, 102, 241, 0.5)' : '1px solid transparent',
                                color: activeSubTab === 'MANAGE' ? '#a5b4fc' : '#94a3b8',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px'
                            }}
                        >
                            Manage Existing ({activeExistingList.length})
                        </button>
                    </div>

                    <div style={{ fontSize: '12px', color: '#64748b' }}>
                        {mediaType === 'IMAGE' ? 'Supports 15+ images' : 'Supports 5+ videos'}
                    </div>
                </div>

                {/* Success & Error Alerts */}
                {successMsg && (
                    <div style={{
                        padding: '10px 14px',
                        background: 'rgba(16, 185, 129, 0.15)',
                        border: '1px solid rgba(16, 185, 129, 0.3)',
                        borderRadius: '8px',
                        color: '#34d399',
                        fontSize: '13px',
                        marginBottom: '16px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                    }}>
                        <CheckCircle size={16} /> {successMsg}
                    </div>
                )}

                {errorMsg && (
                    <div style={{
                        padding: '10px 14px',
                        background: 'rgba(239, 68, 68, 0.15)',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        borderRadius: '8px',
                        color: '#f87171',
                        fontSize: '13px',
                        marginBottom: '16px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                    }}>
                        <AlertCircle size={16} /> {errorMsg}
                    </div>
                )}

                {/* SubTab 1: ADD NEW MEDIA */}
                {activeSubTab === 'ADD' && (
                    <div>
                        {/* Mode Switcher: File vs URL */}
                        <div style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}>
                            <button
                                type="button"
                                onClick={() => setInputMode('FILE')}
                                style={{
                                    padding: '7px 14px',
                                    borderRadius: '8px',
                                    fontSize: '12px',
                                    fontWeight: '600',
                                    cursor: 'pointer',
                                    background: inputMode === 'FILE' ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
                                    border: inputMode === 'FILE' ? '1px solid rgba(255, 255, 255, 0.25)' : '1px solid transparent',
                                    color: inputMode === 'FILE' ? '#fff' : '#94a3b8',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px'
                                }}
                            >
                                <UploadCloud size={14} /> Upload Multiple Files from Device
                            </button>
                            <button
                                type="button"
                                onClick={() => setInputMode('URL')}
                                style={{
                                    padding: '7px 14px',
                                    borderRadius: '8px',
                                    fontSize: '12px',
                                    fontWeight: '600',
                                    cursor: 'pointer',
                                    background: inputMode === 'URL' ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
                                    border: inputMode === 'URL' ? '1px solid rgba(255, 255, 255, 0.25)' : '1px solid transparent',
                                    color: inputMode === 'URL' ? '#fff' : '#94a3b8',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px'
                                }}
                            >
                                <LinkIcon size={14} /> Add by Web / YouTube URL
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            {inputMode === 'FILE' ? (
                                <div style={{ marginBottom: '20px' }}>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        multiple
                                        style={{ display: 'none' }}
                                        accept={mediaType === 'IMAGE' ? 'image/png,image/jpeg,image/webp,image/svg+xml,image/gif' : 'video/mp4,video/webm,video/quicktime'}
                                        onChange={e => {
                                            if (e.target.files && e.target.files.length > 0) {
                                                handleFilesAdded(e.target.files);
                                            }
                                            e.target.value = '';
                                        }}
                                    />

                                    {/* Drag & Drop Area */}
                                    <div
                                        onDragEnter={handleDrag}
                                        onDragLeave={handleDrag}
                                        onDragOver={handleDrag}
                                        onDrop={handleDrop}
                                        onClick={() => fileInputRef.current && fileInputRef.current.click()}
                                        style={{
                                            border: `2px dashed ${dragActive ? 'var(--primary)' : 'rgba(139, 92, 246, 0.35)'}`,
                                            background: dragActive ? 'rgba(139, 92, 246, 0.12)' : 'rgba(255, 255, 255, 0.02)',
                                            borderRadius: '14px',
                                            padding: '24px 20px',
                                            textAlign: 'center',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s ease'
                                        }}
                                    >
                                        <div style={{
                                            width: '44px',
                                            height: '44px',
                                            borderRadius: '12px',
                                            background: 'rgba(139, 92, 246, 0.15)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            margin: '0 auto 10px'
                                        }}>
                                            <UploadCloud size={22} color="var(--primary)" />
                                        </div>
                                        <div style={{ fontSize: '14px', fontWeight: '600', color: '#fff', marginBottom: '4px' }}>
                                            Choose or drag {mediaType === 'IMAGE' ? 'multiple images' : 'multiple videos'} here
                                        </div>
                                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                                            {mediaType === 'IMAGE'
                                                ? 'Add up to 15+ screenshots (PNG, JPG, WEBP, SVG) at once'
                                                : 'Add up to 5+ video walkthroughs (MP4, WebM, MOV)'}
                                        </div>
                                    </div>

                                    {/* Staged Files with Individual Comments */}
                                    {stagedFiles.length > 0 && (
                                        <div style={{ marginTop: '18px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                                                <span style={{ fontSize: '13px', fontWeight: '700', color: '#e2e8f0' }}>
                                                    Staged {mediaType === 'IMAGE' ? 'Images' : 'Videos'} ({stagedFiles.length})
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={handleClearAllStaged}
                                                    style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '12px', cursor: 'pointer' }}
                                                >
                                                    Clear All
                                                </button>
                                            </div>

                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '280px', overflowY: 'auto', paddingRight: '4px' }}>
                                                {stagedFiles.map((staged, idx) => (
                                                    <div
                                                        key={idx}
                                                        style={{
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: '12px',
                                                            background: 'rgba(255, 255, 255, 0.04)',
                                                            border: '1px solid rgba(255, 255, 255, 0.1)',
                                                            borderRadius: '10px',
                                                            padding: '10px'
                                                        }}
                                                    >
                                                        {/* Thumbnail preview */}
                                                        <div style={{ width: '64px', height: '48px', borderRadius: '6px', overflow: 'hidden', background: '#000', flexShrink: 0 }}>
                                                            {mediaType === 'IMAGE' ? (
                                                                <img src={staged.preview} alt="Thumbnail" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                            ) : (
                                                                <video src={staged.preview} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                            )}
                                                        </div>

                                                        {/* File Info & Comment Input */}
                                                        <div style={{ flex: 1, minWidth: 0 }}>
                                                            <div style={{ fontSize: '12px', color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: '4px' }}>
                                                                {staged.file.name} ({Math.round(staged.file.size / 1024)} KB)
                                                            </div>
                                                            <input
                                                                type="text"
                                                                placeholder={`Add comment for this ${mediaType === 'IMAGE' ? 'image' : 'video'} (e.g. 'Overview Dashboard', 'Settings screen')...`}
                                                                value={staged.caption}
                                                                onChange={(e) => handleFileCaptionChange(idx, e.target.value)}
                                                                style={{
                                                                    width: '100%',
                                                                    background: 'rgba(0, 0, 0, 0.3)',
                                                                    border: '1px solid rgba(255, 255, 255, 0.12)',
                                                                    borderRadius: '6px',
                                                                    padding: '6px 10px',
                                                                    color: '#fff',
                                                                    fontSize: '12px',
                                                                    boxSizing: 'border-box'
                                                                }}
                                                            />
                                                        </div>

                                                        {/* Remove single staged file */}
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRemoveStagedFile(idx)}
                                                            style={{
                                                                background: 'rgba(239, 68, 68, 0.1)',
                                                                border: '1px solid rgba(239, 68, 68, 0.25)',
                                                                color: '#ef4444',
                                                                borderRadius: '6px',
                                                                width: '28px',
                                                                height: '28px',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                cursor: 'pointer',
                                                                flexShrink: 0
                                                            }}
                                                            title="Remove file"
                                                        >
                                                            <Trash2 size={13} />
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div style={{ marginBottom: '20px' }}>
                                    <label style={{ display: 'block', fontSize: '12px', color: '#cbd5e1', marginBottom: '6px', fontWeight: '500' }}>
                                        {mediaType === 'IMAGE' ? 'Image Direct URL' : 'Video URL or YouTube Link'}
                                    </label>
                                    <input
                                        type="url"
                                        placeholder={mediaType === 'IMAGE' ? 'https://example.com/screenshot.png' : 'https://www.youtube.com/watch?v=... or .mp4 link'}
                                        style={{
                                            width: '100%',
                                            padding: '12px 14px',
                                            background: 'rgba(0, 0, 0, 0.4)',
                                            color: 'white',
                                            border: '1px solid rgba(255, 255, 255, 0.15)',
                                            borderRadius: '8px',
                                            fontSize: '13px',
                                            boxSizing: 'border-box',
                                            marginBottom: '10px'
                                        }}
                                        value={urlInput}
                                        onChange={e => setUrlInput(e.target.value)}
                                    />

                                    <label style={{ display: 'block', fontSize: '12px', color: '#cbd5e1', marginBottom: '6px', fontWeight: '500' }}>
                                        Comment / Description for this {mediaType === 'IMAGE' ? 'Image' : 'Video'} (Optional)
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g. 'Live Agent Conversation Preview', 'Executive Pipeline View'..."
                                        style={{
                                            width: '100%',
                                            padding: '10px 14px',
                                            background: 'rgba(0, 0, 0, 0.4)',
                                            color: 'white',
                                            border: '1px solid rgba(255, 255, 255, 0.15)',
                                            borderRadius: '8px',
                                            fontSize: '13px',
                                            boxSizing: 'border-box'
                                        }}
                                        value={urlCaption}
                                        onChange={e => setUrlCaption(e.target.value)}
                                    />

                                    {/* Live URL Preview */}
                                    {urlInput.trim() && (
                                        <div style={{ marginTop: '12px', borderRadius: '10px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)', background: '#000' }}>
                                            {mediaType === 'IMAGE' ? (
                                                <img
                                                    src={urlInput}
                                                    alt="URL Preview"
                                                    style={{ width: '100%', maxHeight: '180px', objectFit: 'contain', display: 'block' }}
                                                    onError={(e) => { e.target.style.display = 'none'; }}
                                                />
                                            ) : getYouTubeEmbedUrl(urlInput) ? (
                                                <iframe
                                                    src={getYouTubeEmbedUrl(urlInput)}
                                                    title="YouTube preview"
                                                    style={{ width: '100%', height: '200px', border: 'none', display: 'block' }}
                                                />
                                            ) : (
                                                <video controls src={urlInput} style={{ width: '100%', maxHeight: '180px', display: 'block' }} />
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Actions */}
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '14px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                                <button
                                    type="button"
                                    className="nav-link"
                                    style={{ padding: '9px 16px', background: 'transparent', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '8px', color: '#94a3b8', cursor: 'pointer' }}
                                    onClick={onClose}
                                    disabled={isSaving}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="btn-primary"
                                    disabled={isSaving || (inputMode === 'FILE' && stagedFiles.length === 0) || (inputMode === 'URL' && !urlInput.trim())}
                                    style={{
                                        padding: '9px 20px',
                                        fontSize: '13px',
                                        cursor: isSaving ? 'wait' : 'pointer',
                                        opacity: isSaving ? 0.7 : 1,
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '6px'
                                    }}
                                >
                                    <UploadCloud size={15} />
                                    {isSaving ? 'Saving...' : inputMode === 'FILE' 
                                        ? `Upload ${stagedFiles.length > 0 ? stagedFiles.length : ''} ${mediaType === 'IMAGE' ? 'Image(s)' : 'Video(s)'}`
                                        : `Save ${mediaType === 'IMAGE' ? 'Image' : 'Video'} URL`}
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {/* SubTab 2: MANAGE EXISTING MEDIA & COMMENTS */}
                {activeSubTab === 'MANAGE' && (
                    <div>
                        {activeExistingList.length === 0 ? (
                            <div style={{ padding: '36px 20px', textAlign: 'center', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '12px', border: '1px dashed rgba(255, 255, 255, 0.1)' }}>
                                <div style={{ fontSize: '14px', color: '#cbd5e1', marginBottom: '8px' }}>
                                    No {mediaType.toLowerCase()}s uploaded yet
                                </div>
                                <button
                                    type="button"
                                    className="btn-primary"
                                    onClick={() => setActiveSubTab('ADD')}
                                    style={{ padding: '8px 16px', fontSize: '12px' }}
                                >
                                    <Plus size={14} /> Add First {mediaType === 'IMAGE' ? 'Image' : 'Video'}
                                </button>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '420px', overflowY: 'auto', paddingRight: '4px' }}>
                                {activeExistingList.map((item, index) => {
                                    const itemId = item.id || item.url;
                                    const isEditingThis = editingCommentId === itemId;
                                    const src = formatMediaSrc(item.url);

                                    return (
                                        <div
                                            key={itemId || index}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '14px',
                                                background: 'rgba(255, 255, 255, 0.04)',
                                                border: '1px solid rgba(255, 255, 255, 0.1)',
                                                borderRadius: '10px',
                                                padding: '12px'
                                            }}
                                        >
                                            {/* Preview Thumbnail */}
                                            <div style={{ width: '84px', height: '58px', borderRadius: '8px', overflow: 'hidden', background: '#000', flexShrink: 0, position: 'relative' }}>
                                                {mediaType === 'IMAGE' ? (
                                                    <img src={src} alt={item.caption || 'Media'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                ) : getYouTubeEmbedUrl(item.url) ? (
                                                    <iframe src={getYouTubeEmbedUrl(item.url)} title="video thumbnail" style={{ width: '100%', height: '100%', border: 'none', pointerEvents: 'none' }} />
                                                ) : (
                                                    <video src={src} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                )}
                                                <span style={{ position: 'absolute', bottom: '3px', right: '3px', background: 'rgba(0,0,0,0.7)', fontSize: '10px', padding: '1px 5px', borderRadius: '4px', color: '#fff' }}>
                                                    #{index + 1}
                                                </span>
                                            </div>

                                            {/* Info & Caption Edit */}
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                {isEditingThis ? (
                                                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                                        <input
                                                            type="text"
                                                            value={editingCommentText}
                                                            onChange={e => setEditingCommentText(e.target.value)}
                                                            placeholder="Enter comment for this media..."
                                                            style={{
                                                                flex: 1,
                                                                padding: '6px 10px',
                                                                background: 'rgba(0, 0, 0, 0.5)',
                                                                border: '1px solid rgba(139, 92, 246, 0.5)',
                                                                borderRadius: '6px',
                                                                color: '#fff',
                                                                fontSize: '12px'
                                                            }}
                                                            autoFocus
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => handleSaveCommentEdit(item)}
                                                            disabled={isSaving}
                                                            style={{
                                                                background: '#10b981',
                                                                border: 'none',
                                                                color: '#fff',
                                                                padding: '6px 10px',
                                                                borderRadius: '6px',
                                                                fontSize: '11px',
                                                                cursor: 'pointer',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                gap: '4px'
                                                            }}
                                                        >
                                                            <Check size={13} /> Save
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setEditingCommentId(null)}
                                                            style={{
                                                                background: 'rgba(255,255,255,0.1)',
                                                                border: 'none',
                                                                color: '#cbd5e1',
                                                                padding: '6px 8px',
                                                                borderRadius: '6px',
                                                                fontSize: '11px',
                                                                cursor: 'pointer'
                                                            }}
                                                        >
                                                            Cancel
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                                                            <span style={{ fontSize: '13px', color: item.caption ? '#fff' : '#64748b', fontStyle: item.caption ? 'normal' : 'italic' }}>
                                                                {item.caption ? `💬 "${item.caption}"` : '(No comment added)'}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setEditingCommentId(itemId);
                                                                    setEditingCommentText(item.caption || '');
                                                                }}
                                                                style={{
                                                                    background: 'none',
                                                                    border: 'none',
                                                                    color: '#818cf8',
                                                                    cursor: 'pointer',
                                                                    padding: '2px 4px',
                                                                    display: 'inline-flex',
                                                                    alignItems: 'center',
                                                                    gap: '3px',
                                                                    fontSize: '11px'
                                                                }}
                                                                title="Edit comment"
                                                            >
                                                                <Edit3 size={11} /> {item.caption ? 'Edit' : 'Add Comment'}
                                                            </button>
                                                        </div>
                                                        <div style={{ fontSize: '11px', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                            {item.url}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Delete Item */}
                                            {onRemove && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteExisting(item)}
                                                    disabled={isSaving}
                                                    style={{
                                                        background: 'rgba(239, 68, 68, 0.1)',
                                                        border: '1px solid rgba(239, 68, 68, 0.25)',
                                                        color: '#ef4444',
                                                        padding: '7px 10px',
                                                        borderRadius: '6px',
                                                        fontSize: '12px',
                                                        cursor: 'pointer',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '4px',
                                                        flexShrink: 0
                                                    }}
                                                    title={`Delete this ${mediaType.toLowerCase()}`}
                                                >
                                                    <Trash2 size={13} />
                                                </button>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                            <button
                                type="button"
                                className="btn-primary"
                                onClick={() => setActiveSubTab('ADD')}
                                style={{ padding: '8px 14px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                            >
                                <Plus size={14} /> Add More {mediaType === 'IMAGE' ? 'Images' : 'Videos'}
                            </button>
                            <button
                                type="button"
                                className="nav-link"
                                style={{ padding: '8px 18px', background: 'transparent', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '8px', color: '#94a3b8', cursor: 'pointer' }}
                                onClick={onClose}
                            >
                                Done
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default MediaUploadModal;
