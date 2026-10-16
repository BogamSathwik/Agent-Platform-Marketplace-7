import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, BrainCircuit, Layout, Users, Package, Clock, DollarSign, CheckCircle, Github, Award, Star, MessageSquare, X, Bot, Cpu, Zap, Layers, ShieldCheck, ArrowRight, ExternalLink, Sparkles, FileText, Activity, Image, Video, Film, UploadCloud, Trash2, Maximize2, Play, Eye, RefreshCw, Link as LinkIcon, Calendar, Radio, CheckCircle2, History, Building2, Briefcase, Plus } from 'lucide-react'
import API_BASE_URL from '../config/api'
import MediaUploadModal from '../components/MediaUploadModal'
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

const defaultAgentMediaMap = {};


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
    const [previewMediaZoom, setPreviewMediaZoom] = useState(null) // image url string for full zoom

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
    const [categories, setCategories] = useState(['All', 'Marketing', 'Social Media', 'Hospitality', 'Software development', 'Finance', 'Customer Support', 'Operations'])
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

    // Add New Agent Modal State (for ADMIN & USER)
    const [showAddAgentModal, setShowAddAgentModal] = useState(false)
    const [addingAgent, setAddingAgent] = useState(false)
    const [addAgentError, setAddAgentError] = useState('')
    const [newAgentForm, setNewAgentForm] = useState({
        name: '',
        category: 'Marketing',
        type: 'Autonomous Agent',
        description: '',
        cost: 29,
        usage: 'Daily Operations & Scheduled Execution',
        imageUrl: ''
    })
    const [newAgentImageFile, setNewAgentImageFile] = useState(null)
    const [newAgentImagePreview, setNewAgentImagePreview] = useState(null)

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
            const res = await fetch(`${API_BASE_URL}/api/agents`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${currentToken}`
                },
                body: JSON.stringify(newAgentForm)
            })
            const data = await res.json()
            if (!res.ok) {
                throw new Error(data.error || 'Failed to create agent')
            }

            const createdAgent = data.agent

            // If a file was selected for the image, upload it
            if (newAgentImageFile && createdAgent?.AIA_AGENT_ID) {
                try {
                    const formData = new FormData()
                    formData.append('image', newAgentImageFile)
                    const mediaRes = await fetch(`${API_BASE_URL}/api/agents/${createdAgent.AIA_AGENT_ID}/media`, {
                        method: 'POST',
                        headers: { 'Authorization': `Bearer ${currentToken}` },
                        body: formData
                    })
                    if (mediaRes.ok) {
                        const mediaData = await mediaRes.json()
                        if (mediaData.media?.image_url) {
                            setAgentMediaMap(prev => {
                                const updated = { ...prev, [createdAgent.AIA_AGENT_ID]: mediaData.media }
                                try { localStorage.setItem('agentvise_agents_media', JSON.stringify(updated)) } catch (e) {}
                                return updated
                            })
                        }
                    }
                } catch (imgErr) {
                    console.warn('Image upload error after agent creation:', imgErr)
                }
            } else if (newAgentForm.imageUrl && createdAgent?.AIA_AGENT_ID) {
                setAgentMediaMap(prev => {
                    const updated = {
                        ...prev,
                        [createdAgent.AIA_AGENT_ID]: {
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
                category: 'Marketing',
                type: 'Autonomous Agent',
                description: '',
                cost: 29,
                usage: 'Daily Operations & Scheduled Execution',
                imageUrl: ''
            })
            setNewAgentImageFile(null)
            setNewAgentImagePreview(null)
            alert(`AI Agent "${createdAgent.AIA_AGENT_NAME}" added successfully to the catalog!`)
        } catch (err) {
            setAddAgentError(err.message || 'Error creating agent')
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

    const fetchWithTimeout = async (url, timeoutMs = 3500) => {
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
        // Fetch agents first so they render without waiting for slower endpoints
        fetchWithTimeout(`${API_BASE_URL}/api/marketplace`, 3000).then(agentsRes => {
            if (Array.isArray(agentsRes) && agentsRes.length > 0) {
                setAgents(agentsRes);
                try {
                    localStorage.setItem('agentvise_cached_agents', JSON.stringify(agentsRes));
                } catch (e) { }
            }
        });

        // Fetch categories to populate filter
        fetchWithTimeout(`${API_BASE_URL}/api/categories`, 3000).then(catsRes => {
            if (Array.isArray(catsRes) && catsRes.length > 0) {
                setAllCategories(catsRes);
                const uniqueCats = ['All', ...new Set(catsRes.map(c => c.MAIN_CATEGORY || `${c.MAIN_CATEGORY} - ${c.SUB_CATEGORY}`).filter(Boolean))];
                setCategories(uniqueCats);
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
        if (!item) return { image_url: null, video_url: null };
        const id = type === 'AGENT' ? (item.AIA_AGENT_ID || item.id) : (item.ID || item.id);
        const saved = agentMediaMap[id];
        if (saved && (saved.image_url || saved.video_url)) {
            return saved;
        }
        const fallback = defaultAgentMediaMap[id];
        if (fallback) return fallback;
        return { image_url: null, video_url: null };
    };

    const handleSaveMedia = async (targetId, mediaType, { file, url }) => {
        if (!targetId) return;
        const currentToken = localStorage.getItem('token');
        const authHeaders = currentToken ? { 'Authorization': `Bearer ${currentToken}` } : {};
        const existing = agentMediaMap[targetId] || {};
        let newImageUrl = existing.image_url;
        let newVideoUrl = existing.video_url;

        if (file) {
            const formData = new FormData();
            if (mediaType === 'IMAGE') formData.append('image', file);
            if (mediaType === 'VIDEO') formData.append('video', file);

            try {
                const res = await fetch(`${API_BASE_URL}/api/agents/${targetId}/media`, {
                    method: 'POST',
                    headers: authHeaders,
                    body: formData
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data.media) {
                        newImageUrl = data.media.image_url !== undefined ? data.media.image_url : newImageUrl;
                        newVideoUrl = data.media.video_url !== undefined ? data.media.video_url : newVideoUrl;
                    }
                } else {
                    const errData = await res.json().catch(() => ({}));
                    throw new Error(errData.error || 'Upload response failed');
                }
            } catch (err) {
                console.warn('Backend upload notice:', err.message);
                if (err.message.includes('Permission denied')) {
                    alert(err.message);
                    return;
                }
                const objectUrl = URL.createObjectURL(file);
                if (mediaType === 'IMAGE') newImageUrl = objectUrl;
                if (mediaType === 'VIDEO') newVideoUrl = objectUrl;
            }
        } else if (url) {
            const trimmed = url.trim();
            if (mediaType === 'IMAGE') newImageUrl = trimmed;
            if (mediaType === 'VIDEO') newVideoUrl = trimmed;

            try {
                const res = await fetch(`${API_BASE_URL}/api/agents/${targetId}/media`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', ...authHeaders },
                    body: JSON.stringify({
                        imageUrl: newImageUrl,
                        videoUrl: newVideoUrl
                    })
                });
                if (!res.ok) {
                    const errData = await res.json().catch(() => ({}));
                    if (errData.error) {
                        alert(errData.error);
                        return;
                    }
                }
            } catch (err) {
                console.warn('Could not sync media URL to backend:', err);
            }
        }

        const updatedMap = {
            ...agentMediaMap,
            [targetId]: {
                image_url: newImageUrl,
                video_url: newVideoUrl
            }
        };
        setAgentMediaMap(updatedMap);
        try {
            localStorage.setItem('agentvise_agents_media', JSON.stringify(updatedMap));
        } catch (e) {}
    };

    const handleRemoveMedia = async (targetId, mediaType) => {
        if (!targetId) return;
        const currentToken = localStorage.getItem('token');
        const authHeaders = currentToken ? { 'Authorization': `Bearer ${currentToken}` } : {};
        try {
            const res = await fetch(`${API_BASE_URL}/api/agents/${targetId}/media/${mediaType.toLowerCase()}`, {
                method: 'DELETE',
                headers: authHeaders
            });
            if (!res.ok) {
                const errData = await res.json().catch(() => ({}));
                if (errData.error) {
                    alert(errData.error);
                    return;
                }
            }
        } catch (e) {}

        const existing = agentMediaMap[targetId] || {};
        const updatedMap = {
            ...agentMediaMap,
            [targetId]: {
                ...existing,
                [mediaType === 'IMAGE' ? 'image_url' : 'video_url']: null
            }
        };
        setAgentMediaMap(updatedMap);
        try {
            localStorage.setItem('agentvise_agents_media', JSON.stringify(updatedMap));
        } catch (e) {}
    };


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
        const matchesKeyword = (agent.AIA_AGENT_NAME?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            agent.FUNCTIONALITY_DESCRIPTION?.toLowerCase().includes(searchTerm.toLowerCase()));
        const agentCat = `${agent.BUS_CATEGORY} - ${agent.APP_SUB_CATEGORY}`;
        const matchesCategory = selectedCategory === 'All' || agentCat === selectedCategory || agent.AIA_AGENT_TYPE === selectedCategory;
        const matchesClientFilter = (!isClient || clientFilter !== 'requested') || clientRequestedAgents.includes(Number(agent.AIA_AGENT_ID || agent.id || agent.ID));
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
                            All Agents ({agents.length})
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
                    <BrainCircuit size={18} /> AI Agents
                </button>
                {!isClient && (
                    <>
                        <button
                            onClick={() => { setActiveTab('apps'); setSearchTerm(''); }}
                            className={`tab-btn ${activeTab === 'apps' ? 'active' : ''}`}
                        >
                            <Layout size={18} /> Free Apps
                        </button>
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
                        <button
                            onClick={() => { setActiveTab('job-roles'); setSearchTerm(''); }}
                            className={`tab-btn ${activeTab === 'job-roles' ? 'active' : ''}`}
                        >
                            <Briefcase size={18} /> Job Roles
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
                            placeholder={`Search ${activeTab === 'agents' ? 'AI Agents by title or workflow...' : activeTab}...`}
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
                            <Plus size={18} /> Add New Agent
                        </button>
                    )}
                </div>
            )}

            {loading ? <p style={{ textAlign: 'center' }}>Loading Marketplace contents...</p> : (
                <div className="grid">
                    {activeTab === 'agents' && filteredAgents.map(agent => {
                        const agentMedia = getAgentMedia(agent, 'AGENT');
                        const aid = Number(agent.AIA_AGENT_ID || agent.id || agent.ID);
                        const isRequested = isClient && clientRequestedAgents.includes(aid);
                        return (
                            <div key={aid} className="glass-card stat-card" style={{ display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>
                                {/* Top Image Preview thumbnail if available */}
                                {agentMedia?.image_url && (
                                    <div
                                        style={{
                                            height: '130px',
                                            margin: '-24px -24px 14px -24px',
                                            overflow: 'hidden',
                                            position: 'relative',
                                            background: '#090d16',
                                            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                                            cursor: 'pointer'
                                        }}
                                        onClick={() => {
                                            logUsage(agent, 'AGENT');
                                            setSelectedAgentDetails(agent);
                                        }}
                                    >
                                        <img
                                            src={formatMediaSrc(agentMedia.image_url)}
                                            alt={agent.AIA_AGENT_NAME}
                                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                            onError={(e) => { e.target.parentElement.style.display = 'none'; }}
                                        />
                                        <span style={{ position: 'absolute', bottom: '6px', right: '6px', background: 'rgba(15, 23, 42, 0.75)', padding: '2px 8px', borderRadius: '6px', fontSize: '10px', color: '#cbd5e1' }}>
                                            Interface Preview
                                        </span>
                                    </div>
                                )}

                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px', gap: '8px' }}>
                                    <div className="stat-label">{agent.AIA_AGENT_TYPE || 'Autonomous Agent'}</div>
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
                                                    transition: 'all 0.2s'
                                                }}
                                            >
                                                <UploadCloud size={12} /> {agentMedia?.image_url ? 'Change Image' : 'Add Image'}
                                            </button>
                                        )}
                                    </div>
                                </div>
                                <h3 style={{ margin: '0 0 8px 0', fontSize: '18px' }}>{agent.AIA_AGENT_NAME}</h3>

                                <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '14px', flex: 1, lineHeight: '1.5' }}>
                                    {agent.FUNCTIONALITY_DESCRIPTION}
                                </p>

                                {agent.BUS_CATEGORY && (
                                    <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '14px' }}>
                                        Sector: <span style={{ color: '#fff', fontWeight: '600' }}>{agent.BUS_CATEGORY}</span>
                                    </div>
                                )}

                                <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                                    <span style={{ fontWeight: 'bold', color: 'var(--primary)', fontSize: '18px' }}>${agent.TYPICAL_COST_PER_MONTH_USD || 0}/mo</span>
                                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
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
                        );
                    })}

                    {activeTab === 'apps' && filteredApps.map(app => (
                        <div key={app.ID} className="glass-card stat-card">
                            <div className="stat-label" style={{ marginBottom: '10px' }}>{app.MAIN_CATEGORY}</div>
                            <h3>{app.APP_NAME}</h3>
                            <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '15px' }}>{app.DESCRIPTION}</p>
                            {app.creator_name && (
                                <div style={{ fontSize: '12px', color: 'var(--secondary)', marginBottom: '15px', fontWeight: 'bold' }}>DEVELOPED BY: {app.creator_name}</div>
                            )}
                            <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                    {app.GITHUB_LINK && (
                                        <a href={app.GITHUB_LINK} target="_blank" rel="noreferrer" onClick={() => logUsage(app, 'APP')} className="btn-primary" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', fontSize: '13px' }}>
                                            <Github size={15} /> GitHub
                                        </a>
                                    )}
                                    <button
                                        className="glass-card"
                                        style={{ padding: '8px 14px', fontSize: '13px', color: 'white', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)', cursor: 'pointer' }}
                                        onClick={() => {
                                            logUsage(app, 'APP');
                                            setSelectedAppDetails(app);
                                        }}
                                    >
                                        Docs & Details
                                    </button>
                                </div>
                                {app.CLIENT_COUNT > 0 && (
                                    <div style={{ fontSize: '12px', color: 'var(--secondary)', border: '1px solid var(--secondary)', padding: '4px 8px', borderRadius: '4px', fontWeight: 'bold' }}>
                                        ⭐ Used by {app.CLIENT_COUNT}+ Clients
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}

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

                    {activeTab === 'job-roles' && (
                        <div style={{ gridColumn: '1 / -1' }}>
                            <div className="glass-card" style={{ padding: '30px', marginBottom: '40px' }}>
                                <h2>Automate by Job Role</h2>
                                <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>Select an industry to see which roles can be transitioned to AI agents.</p>
                                <div style={{ minWidth: '300px', maxWidth: '500px' }}>
                                    <label className="stat-label" style={{ marginBottom: '10px', display: 'block' }}>Choose Industry & Niche</label>
                                    <select
                                        className="glass-card"
                                        style={{ width: '100%', padding: '16px', background: 'var(--bg-dark)', color: 'white' }}
                                        value={selectedJobCategory?.ID || ''}
                                        onChange={(e) => {
                                            const cat = allCategories.find(c => c.ID.toString() === e.target.value);
                                            setSelectedJobCategory(cat);
                                            if (cat) fetchJobRoles(cat.ID);
                                        }}
                                    >
                                        <option value="">-- Select Industry Sub-Category --</option>
                                        {allCategories.map(cat => (
                                            <option key={cat.ID} value={cat.ID}>
                                                {cat.MAIN_CATEGORY} - {cat.SUB_CATEGORY}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                {selectedJobCategory && isAdmin && (
                                    <div style={{ marginTop: '20px', display: 'flex', gap: '15px' }}>
                                        <button className="btn-primary" onClick={handleGenerateDraftRoles} disabled={generatingRoles} style={{ fontSize: '12px' }}>
                                            {generatingRoles ? 'Processing AI...' : 'Identify Standard Job Roles'}
                                        </button>
                                        <button className="nav-link" onClick={() => setShowAddRoleModal(true)} style={{ border: '1px solid var(--primary)', borderRadius: '8px', fontSize: '12px' }}>
                                            Add Custom Job Role
                                        </button>
                                    </div>
                                )}
                            </div>

                            <div className="grid">
                                {jobRoles.map(role => (
                                    <div key={role.job_role_id} className="glass-card" style={{ padding: '30px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
                                            <div>
                                                <h3 style={{ margin: 0 }}>{role.role_name}</h3>
                                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '5px' }}>
                                                    {role.manual_hours_per_week} hrs/week | ₹{role.average_monthly_salary_inr.toLocaleString()} salary
                                                </div>
                                            </div>
                                            <div style={{ textAlign: 'right' }}>
                                                <div className="stat-label" style={{ color: 'var(--primary)' }}>Potential Gap</div>
                                                <div style={{ fontSize: '18px', fontWeight: 'bold' }}>{role.suggestedAgents?.length || 0} Agents</div>
                                                {isAdmin && (
                                                    <div style={{ marginTop: '10px', display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                                        <button
                                                            onClick={() => startEditRole(role)}
                                                            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--primary)', padding: '4px 8px', borderRadius: '4px', fontSize: '10px', cursor: 'pointer' }}
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteRole(role.job_role_id)}
                                                            style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', color: '#ef4444', padding: '4px 8px', borderRadius: '4px', fontSize: '10px', cursor: 'pointer' }}
                                                        >
                                                            Delete
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {role.manual_tasks && role.manual_tasks.length > 0 && (
                                            <div style={{ marginBottom: '20px' }}>
                                                <div className="stat-label" style={{ marginBottom: '8px', fontSize: '10px' }}>MANUAL TASKS</div>
                                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                                    {role.manual_tasks.map((task, i) => (
                                                        <span key={i} style={{ fontSize: '11px', background: 'rgba(255,255,255,0.05)', padding: '4px 10px', borderRadius: '15px', border: '1px solid rgba(255,255,255,0.1)' }}>
                                                            {task}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        <div style={{ marginBottom: '25px' }}>
                                            <div className="stat-label" style={{ marginBottom: '10px', fontSize: '11px' }}>Suggested AI Agents</div>
                                            {role.suggestedAgents?.length > 0 ? (
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                                    {role.suggestedAgents.map(agent => (
                                                        <div key={agent.AIA_AGENT_ID} style={{ padding: '12px', background: 'rgba(255,255,255,0.03)', borderRadius: '8px', borderLeft: '3px solid #10b981' }}>
                                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                                                                <div style={{ fontWeight: 'bold', fontSize: '14px' }}>{agent.AIA_AGENT_NAME}</div>
                                                                <div style={{ color: '#10b981', fontWeight: 'bold', fontSize: '12px' }}>{agent.automation_impact_percent}% ROI</div>
                                                            </div>
                                                            <div style={{ fontSize: '12px', opacity: 0.6 }}>{agent.AIA_AGENT_TYPE}</div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div style={{ padding: '20px', textAlign: 'center', background: 'rgba(239, 68, 68, 0.05)', borderRadius: '8px', border: '1px dashed rgba(239, 68, 68, 0.2)' }}>
                                                    <p style={{ fontSize: '12px', color: '#ef4444', marginBottom: '15px' }}>No agents mapped to this role yet.</p>
                                                    {isAdmin && (
                                                        <button
                                                            className="btn-primary"
                                                            style={{ fontSize: '11px', padding: '8px 16px' }}
                                                            onClick={() => handleGenerateAgent(role)}
                                                            disabled={generatingAgent === role.job_role_id}
                                                        >
                                                            {generatingAgent === role.job_role_id ? 'Architecting with AI...' : 'Create Missing AI Agent'}
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}

                                {draftRoles.length > 0 && (
                                    <div style={{ gridColumn: '1 / -1' }}>
                                        <div className="glass-card ink-card" style={{ padding: '20px', marginBottom: '30px', background: 'rgba(59, 130, 246, 0.1)', border: '1px solid var(--primary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                                                <div style={{ background: 'var(--primary)', color: 'white', padding: '8px', borderRadius: '8px' }}><BrainCircuit size={20} /></div>
                                                <div>
                                                    <h3 style={{ margin: 0, fontSize: '16px' }}>AI Identified {draftRoles.length} Common Roles</h3>
                                                    <p style={{ margin: 0, fontSize: '12px', opacity: 0.7 }}>Review and save these standard manual roles for {selectedJobCategory.MAIN_CATEGORY}.</p>
                                                </div>
                                            </div>
                                            {isAdmin && <button className="btn-primary" onClick={handleBulkSaveRoles} style={{ padding: '10px 24px' }}>Save All Roles to DB</button>}
                                        </div>
                                        <div className="grid">
                                            {draftRoles.map((role, idx) => (
                                                <div key={idx} className="glass-card" style={{ padding: '25px', opacity: 0.9, borderStyle: 'dotted' }}>
                                                    <div className="stat-label">AI DRAFT</div>
                                                    <h3 style={{ marginBottom: '10px' }}>{role.role_name}</h3>
                                                    <div style={{ fontSize: '13px', display: 'flex', gap: '15px', marginBottom: '15px' }}>
                                                        <span><strong>Hours:</strong> {role.manual_hours_per_week}h/wk</span>
                                                        <span><strong>Salary:</strong> ₹{role.average_monthly_salary_inr.toLocaleString()}</span>
                                                    </div>
                                                    {role.manual_tasks?.length > 0 && (
                                                        <div style={{ margin: '15px 0', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '10px' }}>
                                                            <div className="stat-label" style={{ fontSize: '10px', marginBottom: '8px' }}>DRAFT TASKS</div>
                                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                                                                {role.manual_tasks.map((task, i) => (
                                                                    <span key={i} style={{ fontSize: '10px', opacity: 0.7 }}>• {task}</span>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                    {role.suggested_agents?.length > 0 && (
                                                        <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '10px' }}>
                                                            <div className="stat-label" style={{ fontSize: '10px', marginBottom: '5px' }}>SUGGESTED AGENTS</div>
                                                            {role.suggested_agents.map((ag, i) => (
                                                                <div key={i} style={{ fontSize: '11px', marginBottom: '4px', color: '#10b981' }}>
                                                                    • {ag.name} ({ag.impact_percent}%)
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {selectedJobCategory && jobRoles.length === 0 && draftRoles.length === 0 && (
                                    <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '60px', background: 'rgba(255,255,255,0.02)', borderRadius: '20px', border: '2px dashed rgba(255,255,255,0.05)' }}>
                                        <Users size={64} style={{ opacity: 0.1, marginBottom: '20px' }} />
                                        <h3>No Roles Defined Yet</h3>
                                        <p style={{ color: 'var(--text-muted)', marginBottom: '30px', maxWidth: '400px', margin: '0 auto 30px' }}>
                                            We haven't listed any manual roles for {selectedJobCategory.MAIN_CATEGORY} yet. Would you like AI to identify common roles and automation potential?
                                        </p>
                                        {isAdmin && (
                                            <button
                                                className="btn-primary"
                                                style={{ padding: '14px 32px', display: 'flex', alignItems: 'center', gap: '10px', margin: '0 auto' }}
                                                onClick={handleGenerateDraftRoles}
                                                disabled={generatingRoles}
                                            >
                                                {generatingRoles ? 'Generating with AI Engine...' : 'Identify Standard Job Roles'}
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {!loading && ((activeTab === 'agents' && filteredAgents.length === 0) ||
                (activeTab === 'apps' && filteredApps.length === 0) ||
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
                            maxWidth: '780px',
                            width: '100%',
                            maxHeight: '88vh',
                            overflowY: 'auto',
                            padding: '36px',
                            position: 'relative',
                            border: '1px solid rgba(139, 92, 246, 0.45)',
                            boxShadow: '0 25px 60px rgba(0, 0, 0, 0.8)'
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
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '18px', marginBottom: '25px', paddingRight: '40px' }}>
                            <div style={{
                                width: '56px',
                                height: '56px',
                                borderRadius: '16px',
                                background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.3) 0%, rgba(59, 130, 246, 0.3) 100%)',
                                border: '1px solid var(--primary)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0
                            }}>
                                <Bot size={32} color="var(--primary)" />
                            </div>
                            <div>
                                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '6px' }}>
                                    <span style={{
                                        fontSize: '11px',
                                        fontWeight: '700',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.5px',
                                        background: 'rgba(139, 92, 246, 0.2)',
                                        color: 'var(--primary)',
                                        padding: '4px 10px',
                                        borderRadius: '20px',
                                        border: '1px solid rgba(139, 92, 246, 0.4)'
                                    }}>
                                        {selectedAgentDetails.AIA_AGENT_TYPE || 'Autonomous Agent'}
                                    </span>
                                    {selectedAgentDetails.BUS_CATEGORY && (
                                        <span style={{
                                            fontSize: '11px',
                                            color: '#94a3b8',
                                            background: 'rgba(255,255,255,0.06)',
                                            padding: '4px 10px',
                                            borderRadius: '20px'
                                        }}>
                                            Sector: {selectedAgentDetails.BUS_CATEGORY}
                                        </span>
                                    )}
                                    <span style={{
                                        fontSize: '11px',
                                        color: '#10b981',
                                        background: 'rgba(16, 185, 129, 0.12)',
                                        padding: '4px 10px',
                                        borderRadius: '20px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '4px'
                                    }}>
                                        <ShieldCheck size={13} /> Active & Verified
                                    </span>
                                </div>
                                <h2 style={{ margin: 0, fontSize: '26px', fontWeight: '700', color: '#fff' }}>
                                    {selectedAgentDetails.AIA_AGENT_NAME}
                                </h2>
                            </div>
                        </div>

                        {/* Top Highlights Grid */}
                        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '14px', marginBottom: '28px' }}>
                            <div className="glass-card" style={{ padding: '16px', background: 'rgba(255,255,255,0.03)' }}>
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>Estimated Cost</div>
                                <div style={{ fontSize: '22px', fontWeight: '800', color: 'var(--primary)' }}>
                                    ${selectedAgentDetails.TYPICAL_COST_PER_MONTH_USD || 0}<span style={{ fontSize: '13px', fontWeight: '400', color: 'var(--text-muted)' }}>/mo</span>
                                </div>
                            </div>
                            <div className="glass-card" style={{ padding: '16px', background: 'rgba(255,255,255,0.03)' }}>
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>Avg. Labor Savings</div>
                                <div style={{ fontSize: '22px', fontWeight: '800', color: '#10b981' }}>
                                    Up to 60%
                                </div>
                            </div>
                            <div className="glass-card" style={{ padding: '16px', background: 'rgba(255,255,255,0.03)' }}>
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>Category Scope</div>
                                <div style={{ fontSize: '14px', fontWeight: '600', color: '#e2e8f0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {selectedAgentDetails.APP_CATEGORY || selectedAgentDetails.BUS_CATEGORY || 'General'}
                                </div>
                            </div>
                            <div className="glass-card" style={{ padding: '16px', background: 'rgba(255,255,255,0.03)' }}>
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>Active Deployments</div>
                                <div style={{ fontSize: '14px', fontWeight: '600', color: '#e2e8f0' }}>
                                    {selectedAgentDetails.CLIENT_COUNT > 0 ? `${selectedAgentDetails.CLIENT_COUNT}+ Clients` : 'Verified Template'}
                                </div>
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
                                {/* 1. When agent was created */}
                                <div className="glass-card telemetry-card" style={{ padding: '16px', background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '8px', fontWeight: '700' }}>
                                        <Clock size={14} color="#60a5fa" /> Created When
                                    </div>
                                    <div style={{ fontSize: '18px', fontWeight: '800', color: '#f8fafc' }}>
                                        {agentReputation?.createdAtFormatted || (loadingReputation ? 'Loading...' : 'Recently Added')}
                                    </div>
                                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                                        {agentReputation?.createdAtTime ? `Deployed at ${agentReputation.createdAtTime}` : (loadingReputation ? 'Fetching telemetry...' : 'Live on Platform')}
                                    </div>
                                </div>

                                {/* 2. Serving duration */}
                                <div className="glass-card telemetry-card" style={{ padding: '16px', background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '8px', fontWeight: '700' }}>
                                        <Zap size={14} color="#fbbf24" /> Serving Duration
                                    </div>
                                    <div style={{ fontSize: '18px', fontWeight: '800', color: '#fbbf24' }}>
                                        {agentReputation ? (agentReputation.servingDurationPrimary || `${agentReputation.servingDurationDays} Days`) : (loadingReputation ? 'Calculating...' : 'Active Service')}
                                    </div>
                                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                                        {agentReputation?.servingDurationSecondary || agentReputation?.servingDurationFormatted || 'Continuous Active Service'}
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
                                {selectedAgentDetails.FUNCTIONALITY_DESCRIPTION || selectedAgentDetails.DESC || 'This pre-trained autonomous agent automates high-volume repetitive workflows, performs real-time decision routing, and delivers standardized outputs without human delays.'}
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

                        {/* Section: Application Interface Image (below description & execution pipeline) */}
                        {(() => {
                            const media = getAgentMedia(selectedAgentDetails, 'AGENT');
                            return (
                                <>
                                    <div style={{ marginBottom: '28px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                                            <h3 style={{ fontSize: '16px', color: '#fff', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <Image size={18} color="#60a5fa" /> Application Interface Preview
                                            </h3>
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                {canAddOrChangeImage && (
                                                    <button
                                                        className="glass-card"
                                                        style={{
                                                            padding: '6px 12px',
                                                            fontSize: '12px',
                                                            color: '#60a5fa',
                                                            background: 'rgba(59, 130, 246, 0.12)',
                                                            border: '1px solid rgba(59, 130, 246, 0.3)',
                                                            cursor: 'pointer',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: '5px'
                                                        }}
                                                        onClick={() => setMediaModal({ agent: selectedAgentDetails, type: 'IMAGE', targetType: 'AGENT' })}
                                                    >
                                                        <UploadCloud size={14} /> {media?.image_url ? 'Change Image' : 'Add Image'}
                                                    </button>
                                                )}
                                                {canDeleteMedia && media?.image_url && (
                                                    <button
                                                        className="glass-card"
                                                        style={{
                                                            padding: '6px 10px',
                                                            fontSize: '12px',
                                                            color: '#ef4444',
                                                            background: 'rgba(239, 68, 68, 0.1)',
                                                            border: '1px solid rgba(239, 68, 68, 0.25)',
                                                            cursor: 'pointer'
                                                        }}
                                                        title="Remove Image"
                                                        onClick={() => handleRemoveMedia(selectedAgentDetails.AIA_AGENT_ID, 'IMAGE')}
                                                    >
                                                        <Trash2 size={13} />
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        {media?.image_url ? (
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
                                                onClick={() => setPreviewMediaZoom(formatMediaSrc(media.image_url))}
                                            >
                                                <img
                                                    src={formatMediaSrc(media.image_url)}
                                                    alt={`${selectedAgentDetails.AIA_AGENT_NAME} interface`}
                                                    style={{
                                                        width: '100%',
                                                        maxHeight: '340px',
                                                        objectFit: 'cover',
                                                        display: 'block'
                                                    }}
                                                    onError={(e) => {
                                                        e.target.style.display = 'none';
                                                    }}
                                                />
                                                <div style={{
                                                    position: 'absolute',
                                                    bottom: '10px',
                                                    right: '10px',
                                                    background: 'rgba(15, 23, 42, 0.75)',
                                                    backdropFilter: 'blur(8px)',
                                                    padding: '6px 12px',
                                                    borderRadius: '8px',
                                                    border: '1px solid rgba(255, 255, 255, 0.1)',
                                                    fontSize: '12px',
                                                    color: '#94a3b8',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '6px'
                                                }}>
                                                    <Maximize2 size={13} /> Click to expand
                                                </div>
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
                                                    No Interface Image Added Yet
                                                </div>
                                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '14px' }}>
                                                    Upload an interface screenshot to showcase how this agent's application looks.
                                                </div>
                                                <button
                                                    type="button"
                                                    className="btn-primary"
                                                    style={{ padding: '8px 16px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px', pointerEvents: 'none' }}
                                                >
                                                    <UploadCloud size={14} /> Add Interface Image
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

                                    {/* Section: Application Demo Video (below interface image) */}
                                    <div style={{ marginBottom: '28px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                                            <h3 style={{ fontSize: '16px', color: '#fff', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <Video size={18} color="#a78bfa" /> Application Working Demo Video
                                            </h3>
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                {canManageVideos && (
                                                    <button
                                                        className="glass-card"
                                                        style={{
                                                            padding: '6px 12px',
                                                            fontSize: '12px',
                                                            color: '#a78bfa',
                                                            background: 'rgba(167, 139, 250, 0.12)',
                                                            border: '1px solid rgba(167, 139, 250, 0.3)',
                                                            cursor: 'pointer',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: '5px'
                                                        }}
                                                        onClick={() => setMediaModal({ agent: selectedAgentDetails, type: 'VIDEO', targetType: 'AGENT' })}
                                                    >
                                                        <UploadCloud size={14} /> {media?.video_url ? 'Change Demo Video' : 'Add Demo Video'}
                                                    </button>
                                                )}
                                                {canDeleteMedia && media?.video_url && (
                                                    <button
                                                        className="glass-card"
                                                        style={{
                                                            padding: '6px 10px',
                                                            fontSize: '12px',
                                                            color: '#ef4444',
                                                            background: 'rgba(239, 68, 68, 0.1)',
                                                            border: '1px solid rgba(239, 68, 68, 0.25)',
                                                            cursor: 'pointer'
                                                        }}
                                                        title="Remove Video"
                                                        onClick={() => handleRemoveMedia(selectedAgentDetails.AIA_AGENT_ID, 'VIDEO')}
                                                    >
                                                        <Trash2 size={13} />
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        {media?.video_url ? (
                                            <div
                                                style={{
                                                    borderRadius: '14px',
                                                    overflow: 'hidden',
                                                    border: '1px solid rgba(167, 139, 250, 0.3)',
                                                    background: '#090d16',
                                                    boxShadow: '0 8px 30px rgba(0, 0, 0, 0.5)'
                                                }}
                                            >
                                                {getYouTubeEmbedUrl(media.video_url) ? (
                                                    <iframe
                                                        src={getYouTubeEmbedUrl(media.video_url)}
                                                        title={`${selectedAgentDetails.AIA_AGENT_NAME} demo video`}
                                                        style={{ width: '100%', height: '320px', border: 'none', display: 'block' }}
                                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                        allowFullScreen
                                                    />
                                                ) : (
                                                    <video
                                                        controls
                                                        playsInline
                                                        preload="metadata"
                                                        style={{ width: '100%', maxHeight: '340px', background: '#000', display: 'block' }}
                                                        src={formatMediaSrc(media.video_url)}
                                                    >
                                                        Your browser does not support the video tag.
                                                    </video>
                                                )}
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
                                                    No Demo Video Added Yet
                                                </div>
                                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '14px' }}>
                                                    Upload an MP4/WebM video or paste a YouTube walkthrough to show this agent in action.
                                                </div>
                                                <button
                                                    type="button"
                                                    className="btn-primary"
                                                    style={{ padding: '8px 16px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px', pointerEvents: 'none', background: 'linear-gradient(135deg, #8b5cf6, #6366f1)' }}
                                                >
                                                    <UploadCloud size={14} /> Add Demo Video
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
                                                    Application demo walkthrough video is currently being recorded for this agent.
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </>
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

                        {/* Modal Action Buttons */}
                        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '30px', paddingTop: '20px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                            {isClient ? (
                                <>
                                    {clientRequestedAgents.includes(Number(selectedAgentDetails.AIA_AGENT_ID || selectedAgentDetails.id || selectedAgentDetails.ID)) ? (
                                        <div
                                            style={{
                                                flex: '1 1 220px',
                                                padding: '14px 20px',
                                                borderRadius: '10px',
                                                background: 'rgba(16, 185, 129, 0.15)',
                                                border: '1px solid rgba(16, 185, 129, 0.4)',
                                                color: '#34d399',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '8px',
                                                fontWeight: '700',
                                                fontSize: '14px'
                                            }}
                                        >
                                            <CheckCircle2 size={18} /> Requested for Your Business
                                        </div>
                                    ) : (
                                        <button
                                            className="btn-primary"
                                            style={{
                                                flex: '1 1 220px',
                                                padding: '14px 20px',
                                                fontSize: '14px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '8px',
                                                cursor: 'pointer',
                                                boxShadow: '0 4px 20px rgba(99, 102, 241, 0.35)'
                                            }}
                                            disabled={requestingAgentId === Number(selectedAgentDetails.AIA_AGENT_ID || selectedAgentDetails.id || selectedAgentDetails.ID)}
                                            onClick={() => handleRequestAgent(selectedAgentDetails)}
                                        >
                                            <Sparkles size={16} />
                                            {requestingAgentId === Number(selectedAgentDetails.AIA_AGENT_ID || selectedAgentDetails.id || selectedAgentDetails.ID)
                                                ? 'Recording Request...'
                                                : 'Request this Agent for My Business'}
                                        </button>
                                    )}
                                    <button
                                        className="glass-card"
                                        style={{ flex: '1 1 140px', padding: '14px 20px', fontSize: '14px', color: 'white', background: 'rgba(255, 255, 255, 0.07)', border: '1px solid rgba(255, 255, 255, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer' }}
                                        onClick={() => {
                                            setSelectedAgentDetails(null);
                                            navigate('/roi');
                                        }}
                                    >
                                        <DollarSign size={17} /> Calculate ROI
                                    </button>
                                </>
                            ) : (
                                <>
                                    {canHireExperts && (
                                        <button
                                            className="btn-primary"
                                            style={{ flex: '1 1 180px', padding: '14px 20px', fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer' }}
                                            onClick={() => {
                                                const defaultExp = experts[0] || { name: 'Assigned AI Engineer', ratingTotal: 4.9 };
                                                setHiringModal({ expert: defaultExp, type: 'AGENT' });
                                                setHireForm({ targetId: selectedAgentDetails.AIA_AGENT_ID });
                                                setSelectedAgentDetails(null);
                                            }}
                                        >
                                            <Users size={17} /> Hire Expert to Implement
                                        </button>
                                    )}
                                    {canAddOrChangeImage && (
                                        <button
                                            className="glass-card"
                                            style={{
                                                flex: '1 1 140px',
                                                padding: '14px 18px',
                                                fontSize: '14px',
                                                color: '#60a5fa',
                                                background: 'rgba(59, 130, 246, 0.12)',
                                                border: '1px solid rgba(59, 130, 246, 0.35)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '8px',
                                                cursor: 'pointer'
                                            }}
                                            onClick={() => setMediaModal({ agent: selectedAgentDetails, type: 'IMAGE', targetType: 'AGENT' })}
                                        >
                                            <Image size={17} /> {getAgentMedia(selectedAgentDetails, 'AGENT')?.image_url ? 'Change Image' : 'Add Image'}
                                        </button>
                                    )}
                                    {canManageVideos && (
                                        <button
                                            className="glass-card"
                                            style={{
                                                flex: '1 1 140px',
                                                padding: '14px 18px',
                                                fontSize: '14px',
                                                color: '#a78bfa',
                                                background: 'rgba(139, 92, 246, 0.12)',
                                                border: '1px solid rgba(139, 92, 246, 0.35)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '8px',
                                                cursor: 'pointer'
                                            }}
                                            onClick={() => setMediaModal({ agent: selectedAgentDetails, type: 'VIDEO', targetType: 'AGENT' })}
                                        >
                                            <Video size={17} /> {getAgentMedia(selectedAgentDetails, 'AGENT')?.video_url ? 'Change Demo Video' : 'Add Demo Video'}
                                        </button>
                                    )}
                                    <button
                                        className="glass-card"
                                        style={{ flex: '1 1 150px', padding: '14px 20px', fontSize: '14px', color: 'white', background: 'rgba(255, 255, 255, 0.07)', border: '1px solid rgba(255, 255, 255, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer' }}
                                        onClick={() => {
                                            setSelectedAgentDetails(null);
                                            navigate('/roi');
                                        }}
                                    >
                                        <DollarSign size={17} /> Calculate ROI
                                    </button>
                                </>
                            )}
                            <button
                                className="nav-link"
                                style={{ padding: '14px 20px', background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', cursor: 'pointer' }}
                                onClick={() => setSelectedAgentDetails(null)}
                            >
                                Close
                            </button>
                        </div>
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
                            border: '1px solid rgba(59, 130, 246, 0.45)',
                            boxShadow: '0 25px 60px rgba(0, 0, 0, 0.8)'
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

                        {/* Open Source App Media Sections */}
                        {(() => {
                            const appMedia = getAgentMedia(selectedAppDetails, 'APP');
                            return (
                                <>
                                    {/* App Interface Image */}
                                    <div style={{ marginBottom: '20px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                            <h4 style={{ color: '#fff', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <Image size={16} color="#60a5fa" /> Application Interface Preview
                                            </h4>
                                            {isAdmin && (
                                                <div style={{ display: 'flex', gap: '6px' }}>
                                                    <button
                                                        className="glass-card"
                                                        style={{ padding: '4px 10px', fontSize: '11px', color: '#60a5fa', cursor: 'pointer' }}
                                                        onClick={() => setMediaModal({ agent: selectedAppDetails, type: 'IMAGE', targetType: 'APP' })}
                                                    >
                                                        <UploadCloud size={12} /> {appMedia?.image_url ? 'Change Image' : 'Add Image'}
                                                    </button>
                                                    {appMedia?.image_url && (
                                                        <button
                                                            className="glass-card"
                                                            style={{ padding: '4px 8px', fontSize: '11px', color: '#ef4444', cursor: 'pointer' }}
                                                            onClick={() => handleRemoveMedia(selectedAppDetails.ID, 'IMAGE')}
                                                        >
                                                            <Trash2 size={12} />
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        {appMedia?.image_url ? (
                                            <div
                                                style={{ borderRadius: '10px', overflow: 'hidden', border: '1px solid rgba(59, 130, 246, 0.3)', cursor: 'pointer', background: '#000' }}
                                                onClick={() => setPreviewMediaZoom(formatMediaSrc(appMedia.image_url))}
                                            >
                                                <img src={formatMediaSrc(appMedia.image_url)} alt="App Interface" style={{ width: '100%', maxHeight: '250px', objectFit: 'cover', display: 'block' }} />
                                            </div>
                                        ) : isAdmin ? (
                                            <div
                                                onClick={() => setMediaModal({ agent: selectedAppDetails, type: 'IMAGE', targetType: 'APP' })}
                                                style={{ padding: '16px', borderRadius: '10px', border: '1px dashed rgba(59, 130, 246, 0.3)', textAlign: 'center', cursor: 'pointer', fontSize: '12px', color: '#94a3b8' }}
                                            >
                                                Click to upload interface screenshot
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
                                            </h4>
                                            {isAdmin && (
                                                <div style={{ display: 'flex', gap: '6px' }}>
                                                    <button
                                                        className="glass-card"
                                                        style={{ padding: '4px 10px', fontSize: '11px', color: '#a78bfa', cursor: 'pointer' }}
                                                        onClick={() => setMediaModal({ agent: selectedAppDetails, type: 'VIDEO', targetType: 'APP' })}
                                                    >
                                                        <UploadCloud size={12} /> {appMedia?.video_url ? 'Change Demo Video' : 'Add Demo Video'}
                                                    </button>
                                                    {appMedia?.video_url && (
                                                        <button
                                                            className="glass-card"
                                                            style={{ padding: '4px 8px', fontSize: '11px', color: '#ef4444', cursor: 'pointer' }}
                                                            onClick={() => handleRemoveMedia(selectedAppDetails.ID, 'VIDEO')}
                                                        >
                                                            <Trash2 size={12} />
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        {appMedia?.video_url ? (
                                            <div style={{ borderRadius: '10px', overflow: 'hidden', border: '1px solid rgba(167, 139, 250, 0.3)', background: '#000' }}>
                                                {getYouTubeEmbedUrl(appMedia.video_url) ? (
                                                    <iframe src={getYouTubeEmbedUrl(appMedia.video_url)} title="App demo video" style={{ width: '100%', height: '220px', border: 'none', display: 'block' }} allowFullScreen />
                                                ) : (
                                                    <video controls playsInline style={{ width: '100%', maxHeight: '220px', display: 'block' }} src={formatMediaSrc(appMedia.video_url)} />
                                                )}
                                            </div>
                                        ) : isAdmin ? (
                                            <div
                                                onClick={() => setMediaModal({ agent: selectedAppDetails, type: 'VIDEO', targetType: 'APP' })}
                                                style={{ padding: '16px', borderRadius: '10px', border: '1px dashed rgba(167, 139, 250, 0.3)', textAlign: 'center', cursor: 'pointer', fontSize: '12px', color: '#94a3b8' }}
                                            >
                                                Click to upload application demo video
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
                    </div>
                </div>
            )}

            {/* Media Upload & Manager Modal */}
            <MediaUploadModal
                isOpen={Boolean(mediaModal)}
                target={mediaModal?.agent}
                targetType={mediaModal?.targetType || 'AGENT'}
                initialMediaType={mediaModal?.type || 'IMAGE'}
                allowedMediaTypes={canManageVideos ? ['IMAGE', 'VIDEO'] : ['IMAGE']}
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
                                        Business Category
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
                                        <option value="Marketing">Marketing</option>
                                        <option value="Social Media">Social Media</option>
                                        <option value="Hospitality">Hospitality</option>
                                        <option value="Software development">Software development</option>
                                        <option value="Finance">Finance</option>
                                        <option value="Customer Support">Customer Support</option>
                                        <option value="Operations">Operations</option>
                                    </select>
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#cbd5e1', marginBottom: '6px' }}>
                                        Agent Type
                                    </label>
                                    <select
                                        value={newAgentForm.type}
                                        onChange={e => setNewAgentForm({ ...newAgentForm, type: e.target.value })}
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
                                        <option value="Autonomous Agent">Autonomous Agent</option>
                                        <option value="Workflow Assistant">Workflow Assistant</option>
                                        <option value="Decision Engine">Decision Engine</option>
                                        <option value="Customer Copilot">Customer Copilot</option>
                                    </select>
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#cbd5e1', marginBottom: '6px' }}>
                                        Estimated Cost / Mo ($)
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={newAgentForm.cost}
                                        onChange={e => setNewAgentForm({ ...newAgentForm, cost: e.target.value })}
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
                                        Operation Cadence
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g. 24/7 Automated Trigger"
                                        value={newAgentForm.usage}
                                        onChange={e => setNewAgentForm({ ...newAgentForm, usage: e.target.value })}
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

            {/* Lightbox Image Zoom Modal */}
            {previewMediaZoom && (
                <div
                    className="modal-overlay"
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(0, 0, 0, 0.92)',
                        backdropFilter: 'blur(10px)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 1200,
                        padding: '24px'
                    }}
                    onClick={() => setPreviewMediaZoom(null)}
                >
                    <div style={{ position: 'relative', maxWidth: '90vw', maxHeight: '90vh' }} onClick={e => e.stopPropagation()}>
                        <button
                            onClick={() => setPreviewMediaZoom(null)}
                            style={{
                                position: 'absolute',
                                right: '-16px',
                                top: '-16px',
                                background: '#1e293b',
                                border: '1px solid rgba(255,255,255,0.2)',
                                color: 'white',
                                borderRadius: '50%',
                                width: '38px',
                                height: '38px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                zIndex: 10
                            }}
                        >
                            <X size={20} />
                        </button>
                        <img
                            src={previewMediaZoom}
                            alt="Full Zoom Preview"
                            style={{
                                maxWidth: '100%',
                                maxHeight: '88vh',
                                objectFit: 'contain',
                                borderRadius: '14px',
                                border: '1px solid rgba(255,255,255,0.15)',
                                boxShadow: '0 25px 60px rgba(0,0,0,0.9)'
                            }}
                        />
                    </div>
                </div>
            )}
        </div>
    )
}

export default Marketplace
