import React, { useState, useRef, useEffect } from 'react';
import { X, UploadCloud, Link as LinkIcon, Image, Video, CheckCircle, Trash2, AlertCircle } from 'lucide-react';

const getYouTubeEmbedUrl = (url) => {
    if (!url || typeof url !== 'string') return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? `https://www.youtube.com/embed/${match[2]}` : null;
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
    const [inputMode, setInputMode] = useState('FILE'); // 'FILE' | 'URL'
    const [selectedFile, setSelectedFile] = useState(null);
    const [filePreview, setFilePreview] = useState(null);
    const [urlInput, setUrlInput] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [dragActive, setDragActive] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    const fileInputRef = useRef(null);
    const targetId = targetType === 'AGENT' ? (target.AIA_AGENT_ID || target.id) : (target.ID || target.id);
    const targetName = target.AIA_AGENT_NAME || target.APP_NAME || 'Application';

    useEffect(() => {
        const validType = allowedMediaTypes.includes(initialMediaType) ? initialMediaType : (allowedMediaTypes[0] || 'IMAGE');
        setMediaType(validType);
        setSelectedFile(null);
        setFilePreview(null);
        setErrorMsg('');
        const existingUrl = validType === 'IMAGE' ? currentMedia?.image_url : currentMedia?.video_url;
        setUrlInput(existingUrl || '');
    }, [initialMediaType, isOpen, targetId, allowedMediaTypes]);

    useEffect(() => {
        const existingUrl = mediaType === 'IMAGE' ? currentMedia?.image_url : currentMedia?.video_url;
        setUrlInput(existingUrl || '');
        setSelectedFile(null);
        setFilePreview(null);
        setErrorMsg('');
    }, [mediaType]);

    const handleFileChange = (file) => {
        if (!file) return;

        if (mediaType === 'IMAGE') {
            if (!file.type.startsWith('image/')) {
                setErrorMsg('Please select a valid image file (PNG, JPG, WEBP, SVG, GIF)');
                return;
            }
        } else {
            if (!file.type.startsWith('video/') && !file.name.match(/\.(mp4|webm|mov|ogg|mkv)$/i)) {
                setErrorMsg('Please select a valid video file (MP4, WebM, MOV)');
                return;
            }
        }

        setErrorMsg('');
        setSelectedFile(file);
        const objUrl = URL.createObjectURL(file);
        setFilePreview(objUrl);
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
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFileChange(e.dataTransfer.files[0]);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        setIsSaving(true);

        try {
            if (inputMode === 'FILE') {
                if (!selectedFile) {
                    setErrorMsg('Please select a file to upload or enter a URL');
                    setIsSaving(false);
                    return;
                }
                await onSave(targetId, mediaType, { file: selectedFile });
            } else {
                if (!urlInput.trim()) {
                    setErrorMsg('Please enter a valid media URL');
                    setIsSaving(false);
                    return;
                }
                await onSave(targetId, mediaType, { url: urlInput.trim() });
            }
            onClose();
        } catch (err) {
            setErrorMsg(err.message || 'Failed to save media. Please try again.');
        } finally {
            setIsSaving(false);
        }
    };

    const existingMediaUrl = mediaType === 'IMAGE' ? currentMedia?.image_url : currentMedia?.video_url;

    return (
        <div
            className="modal-overlay"
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(5, 7, 18, 0.85)',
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
                    maxWidth: '560px',
                    width: '100%',
                    maxHeight: '90vh',
                    overflowY: 'auto',
                    padding: '30px',
                    position: 'relative',
                    border: '1px solid rgba(139, 92, 246, 0.4)',
                    boxShadow: '0 25px 60px rgba(0, 0, 0, 0.85)',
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
                <div style={{ marginBottom: '20px', paddingRight: '30px' }}>
                    <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--primary)', fontWeight: '700', marginBottom: '4px' }}>
                        Media Manager
                    </div>
                    <h2 style={{ margin: 0, fontSize: '20px', color: '#fff', fontWeight: '700' }}>
                        {existingMediaUrl ? (mediaType === 'IMAGE' ? 'Change Image' : 'Change Demo Video') : (mediaType === 'IMAGE' ? 'Add Image' : 'Add Demo Video')} for {targetName}
                    </h2>
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>
                        {allowedMediaTypes.includes('VIDEO') 
                            ? 'Upload an interface screenshot or working demo video for this agent.'
                            : 'Upload or change the application interface screenshot for this agent.'}
                    </div>
                </div>

                {/* Media Type Tabs (Image vs Video) */}
                {allowedMediaTypes.includes('VIDEO') ? (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '20px', background: 'rgba(255,255,255,0.04)', padding: '4px', borderRadius: '12px' }}>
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
                                gap: '6px',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease'
                            }}
                        >
                            <Image size={16} /> Interface Image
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
                                gap: '6px',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease'
                            }}
                        >
                            <Video size={16} /> Demo Video
                        </button>
                    </div>
                ) : (
                    <div style={{ marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.25)', padding: '8px 14px', borderRadius: '10px', fontSize: '12px', color: '#93c5fd' }}>
                        <Image size={16} color="#60a5fa" />
                        <span><strong>Interface Image Permission:</strong> You have permission to add and change images for this agent.</span>
                    </div>
                )}

                {/* Upload Mode Selector (File vs URL) */}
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
                        <UploadCloud size={14} /> Upload File from Computer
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
                        <LinkIcon size={14} /> Paste Web URL
                    </button>
                </div>

                {/* Main Input Form */}
                <form onSubmit={handleSubmit}>
                    {inputMode === 'FILE' ? (
                        <div style={{ marginBottom: '20px' }}>
                            <input
                                ref={fileInputRef}
                                type="file"
                                style={{ display: 'none' }}
                                accept={mediaType === 'IMAGE' ? 'image/png,image/jpeg,image/webp,image/svg+xml,image/gif' : 'video/mp4,video/webm,video/quicktime'}
                                onChange={e => {
                                    if (e.target.files && e.target.files[0]) {
                                        handleFileChange(e.target.files[0]);
                                    }
                                }}
                            />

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
                                    padding: '30px 20px',
                                    textAlign: 'center',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s ease'
                                }}
                            >
                                <div style={{
                                    width: '48px',
                                    height: '48px',
                                    borderRadius: '12px',
                                    background: 'rgba(139, 92, 246, 0.15)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    margin: '0 auto 12px'
                                }}>
                                    <UploadCloud size={24} color="var(--primary)" />
                                </div>
                                <div style={{ fontSize: '14px', fontWeight: '600', color: '#fff', marginBottom: '4px' }}>
                                    {selectedFile ? selectedFile.name : `Choose or drag ${mediaType === 'IMAGE' ? 'an image' : 'a video'} file here`}
                                </div>
                                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                                    {mediaType === 'IMAGE'
                                        ? 'Supports PNG, JPG, WEBP, SVG, GIF (Recommended 1200x800)'
                                        : 'Supports MP4, WebM, MOV walkthroughs (Up to 100MB)'}
                                </div>
                                {selectedFile && (
                                    <div style={{ marginTop: '10px', fontSize: '12px', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                                        <CheckCircle size={14} /> Ready to save ({Math.round(selectedFile.size / 1024)} KB)
                                    </div>
                                )}
                            </div>

                            {/* File Preview */}
                            {filePreview && (
                                <div style={{ marginTop: '16px', borderRadius: '10px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)', background: '#000' }}>
                                    {mediaType === 'IMAGE' ? (
                                        <img src={filePreview} alt="Preview" style={{ width: '100%', maxHeight: '200px', objectFit: 'contain', display: 'block' }} />
                                    ) : (
                                        <video controls src={filePreview} style={{ width: '100%', maxHeight: '200px', display: 'block' }} />
                                    )}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div style={{ marginBottom: '20px' }}>
                            <label style={{ display: 'block', fontSize: '12px', color: '#cbd5e1', marginBottom: '8px', fontWeight: '500' }}>
                                {mediaType === 'IMAGE' ? 'Image Direct URL' : 'Video URL or YouTube Link'}
                            </label>
                            <input
                                type="url"
                                className="glass-card"
                                placeholder={mediaType === 'IMAGE' ? 'https://example.com/app-screenshot.png' : 'https://www.youtube.com/watch?v=... or .mp4 link'}
                                style={{
                                    width: '100%',
                                    padding: '14px 16px',
                                    background: 'rgba(0, 0, 0, 0.4)',
                                    color: 'white',
                                    border: '1px solid rgba(255, 255, 255, 0.15)',
                                    borderRadius: '10px',
                                    fontSize: '14px',
                                    boxSizing: 'border-box'
                                }}
                                value={urlInput}
                                onChange={e => setUrlInput(e.target.value)}
                            />

                            {/* Live URL Preview */}
                            {urlInput.trim() && (
                                <div style={{ marginTop: '14px', borderRadius: '10px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)', background: '#000' }}>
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

                    {/* Bottom Actions */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginTop: '24px', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                        <div>
                            {existingMediaUrl && (
                                <button
                                    type="button"
                                    onClick={async () => {
                                        if (window.confirm(`Are you sure you want to remove this ${mediaType.toLowerCase()}?`)) {
                                            setIsSaving(true);
                                            await onRemove(targetId, mediaType);
                                            setIsSaving(false);
                                            onClose();
                                        }
                                    }}
                                    style={{
                                        background: 'rgba(239, 68, 68, 0.12)',
                                        border: '1px solid rgba(239, 68, 68, 0.3)',
                                        color: '#ef4444',
                                        padding: '10px 14px',
                                        borderRadius: '8px',
                                        fontSize: '13px',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '6px'
                                    }}
                                >
                                    <Trash2 size={14} /> Remove Current
                                </button>
                            )}
                        </div>

                        <div style={{ display: 'flex', gap: '10px' }}>
                            <button
                                type="button"
                                className="nav-link"
                                style={{ padding: '10px 18px', cursor: 'pointer', background: 'transparent', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', color: '#94a3b8' }}
                                onClick={onClose}
                                disabled={isSaving}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="btn-primary"
                                style={{ padding: '10px 22px', fontSize: '14px', cursor: isSaving ? 'wait' : 'pointer', opacity: isSaving ? 0.7 : 1 }}
                                disabled={isSaving}
                            >
                                {isSaving ? 'Saving...' : existingMediaUrl ? (mediaType === 'IMAGE' ? 'Change Image' : 'Change Demo Video') : (mediaType === 'IMAGE' ? 'Add Image' : 'Add Demo Video')}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default MediaUploadModal;
