import React, { useState, useEffect } from 'react'
import { Clock, CheckCircle, BrainCircuit, Layout, UserCircle, Package, Plus, FileText, BarChart3, BookOpen, Sparkles, Target, Edit3, Zap } from 'lucide-react'
import API_BASE_URL from '../config/api'

const MyContracts = () => {
    const [contracts, setContracts] = useState([])
    const [loading, setLoading] = useState(true)
    const [filter, setFilter] = useState('ACTIVE') // 'ACTIVE', 'COMPLETED', 'PENDING'
    const [reviewModal, setReviewModal] = useState(null)
    const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' })
    const [manageModal, setManageModal] = useState(null)
    const [manageForm, setManageForm] = useState({
        br_document: '', tr_document: '', use_cases: '', quality_level: 'STANDARD', user_estimate: ''
    })
    const [registerModal, setRegisterModal] = useState(false)
    const [registerForm, setRegisterForm] = useState({ targetName: '', targetType: 'AGENT', price: '', description: '' })
    const [registerFile, setRegisterFile] = useState(null)
    const [registerDocType, setRegisterDocType] = useState('BR')
    const [usageModal, setUsageModal] = useState(null)
    const [usageLogs, setUsageLogs] = useState([])
    const [loadingUsage, setLoadingUsage] = useState(false)
    const [agentUrlInput, setAgentUrlInput] = useState('')
    const [useCasesModal, setUseCasesModal] = useState(null)
    const [editingUseCases, setEditingUseCases] = useState('')
    const [isEditingUseCases, setIsEditingUseCases] = useState(false)
    const [savingUseCases, setSavingUseCases] = useState(false)

    const openUseCasesModal = (contract) => {
        setUseCasesModal(contract)
        setEditingUseCases(contract.use_cases || '')
        setIsEditingUseCases(false)
    }

    const handleSaveUseCases = async () => {
        if (!useCasesModal) return
        setSavingUseCases(true)
        try {
            const token = localStorage.getItem('token')
            const res = await fetch(`${API_BASE_URL}/api/user/contracts/${useCasesModal._id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ use_cases: editingUseCases })
            })
            if (res.ok) {
                alert('Use cases saved successfully!')
                setUseCasesModal(prev => ({ ...prev, use_cases: editingUseCases }))
                setIsEditingUseCases(false)
                fetchMyContracts()
            } else {
                alert('Failed to save use cases')
            }
        } catch (err) {
            console.error('Save use cases error:', err)
            alert('An error occurred while saving use cases.')
        } finally {
            setSavingUseCases(false)
        }
    }

    const getAgentPresetUseCases = (targetName = '', targetType = 'AGENT') => {
        const name = (targetName || '').toLowerCase()

        if (name.includes('scrap') || name.includes('crawler') || name.includes('extractor')) {
            return [
                {
                    title: 'Automated Competitor & Price Scraping',
                    icon: '🛒',
                    category: 'Market Intelligence',
                    description: 'Extract catalog pricing, discounts, and inventory availability across multiple e-commerce or competitor websites automatically.',
                    inputs: 'Target website URLs, CSS/XPath selectors, frequency (e.g. daily/hourly)',
                    outputs: 'Structured JSON/CSV datasets, database webhooks, price-drop alert emails',
                    benefit: 'Eliminates 95% of manual copy-pasting and ensures real-time pricing strategy updates.'
                },
                {
                    title: 'B2B Lead Generation & Directory Extraction',
                    icon: '🎯',
                    category: 'Sales & Growth',
                    description: 'Crawl business registries and directory listings to harvest contact emails, phone numbers, and company profiles.',
                    inputs: 'Directory search query, location filters, target industry keywords',
                    outputs: 'Cleaned lead lists, direct export to CRM (Salesforce / Hubspot / MySQL)',
                    benefit: 'Accelerates outbound pipeline creation with verified company contact info.'
                },
                {
                    title: 'Real-Time News & Regulatory Compliance Monitoring',
                    icon: '📰',
                    category: 'Risk & Legal',
                    description: 'Monitor regulatory portals, press releases, and news portals for keyword triggers and policy changes.',
                    inputs: 'Regulatory portal links, risk keyword lists (e.g., sanction, compliance, audit)',
                    outputs: 'Daily summary digest, high-priority Slack/Email alert triggers',
                    benefit: 'Keeps legal and risk teams updated ahead of compliance deadlines.'
                },
                {
                    title: 'System Integration & Scheduled Webhooks',
                    icon: '⚡',
                    category: 'DevOps & Data Sync',
                    description: 'Automatically pipe scraped web payload data into downstream backend APIs or automated databases.',
                    inputs: 'Scraper Runner WebSocket connection or Webhook Endpoint URL',
                    outputs: 'Instant JSON payload dispatch into AIA_AGENT_USAGE and DB tables',
                    benefit: 'Seamless end-to-end data pipeline automation.'
                }
            ]
        }

        if (name.includes('compa') || name.includes('compar') || name.includes('benchmark')) {
            return [
                {
                    title: 'Automated Feature Parity & Spec Comparison',
                    icon: '📊',
                    category: 'Product & Strategy',
                    description: 'Compare product offerings, technical specifications, and tier limits against competing solutions.',
                    inputs: 'Product matrix criteria, competitor product URLs, target feature lists',
                    outputs: 'Interactive feature comparison grid, side-by-side gap report',
                    benefit: 'Highlights key competitive advantages and gaps instantly.'
                },
                {
                    title: 'Market Pricing & ROI Benchmarking',
                    icon: '💰',
                    category: 'Finance & Sales',
                    description: 'Calculate unit economics, ROI comparisons, and total cost of ownership across competing options.',
                    inputs: 'Usage volume, licensing cost model, implementation hours',
                    outputs: 'ROI breakdown chart, client proposal comparison sheet',
                    benefit: 'Accelerates deal closing with empirical ROI proof.'
                },
                {
                    title: 'Vendor Evaluation & Quality Assessment',
                    icon: '🏆',
                    category: 'Procurement',
                    description: 'Evaluate vendor capabilities, SLAs, and performance metrics for enterprise purchasing.',
                    inputs: 'Vendor proposal specs, required compliance criteria',
                    outputs: 'Scored vendor matrix and recommendation summary',
                    benefit: 'Reduces vendor evaluation cycle time from weeks to hours.'
                }
            ]
        }

        if (name.includes('artifact') || name.includes('verification') || name.includes('audit')) {
            return [
                {
                    title: 'Automated Code & Document Compliance Check',
                    icon: '🔍',
                    category: 'Quality Assurance',
                    description: 'Verify project deliverables against Business Requirements (BR) and Technical Requirements (TR).',
                    inputs: 'Uploaded document artifacts (PDF/DOCX/TXT), target quality rules',
                    outputs: 'Verification pass/fail score, missing requirement alert report',
                    benefit: 'Ensures zero requirement drift prior to client delivery.'
                },
                {
                    title: 'Automated Test & Build Log Verification',
                    icon: '🛡️',
                    category: 'Software Architecture',
                    description: 'Inspect build outputs, test coverage results, and dependency manifests for vulnerabilities.',
                    inputs: 'Build artifact outputs, test result JSON/XML',
                    outputs: 'Audit certificate, discrepancy breakdown',
                    benefit: 'Guarantees production readiness and security compliance.'
                }
            ]
        }

        return [
            {
                title: 'Automated Workflow & Task Execution',
                icon: '🚀',
                category: 'Operations',
                description: 'Automate high-frequency repetitive tasks with intelligent triggers and autonomous decision logic.',
                inputs: 'Task parameters, user input triggers, scheduled intervals',
                outputs: 'Completed task logs, database records, notification triggers',
                benefit: 'Saves 80%+ operational effort with zero human error.'
            },
            {
                title: 'Real-Time Telemetry & Data Processing',
                icon: '📈',
                category: 'Analytics',
                description: 'Ingest user interactions or machine events and produce structured operational metrics.',
                inputs: 'API endpoints, telemetry script tags, WebSocket streams',
                outputs: 'Daily execution dashboards, user active metrics, performance logs',
                benefit: 'Provides complete visibility into application and agent performance.'
            },
            {
                title: 'Enterprise Integration & Webhook Automation',
                icon: '🔗',
                category: 'System Integration',
                description: 'Bridge custom frontend applications with specialized backend microservices and AI agent models.',
                inputs: 'Configured Webhook URL, authentication bearer tokens',
                outputs: 'Synchronized cross-platform data flows',
                benefit: 'Unifies siloed systems into a cohesive automated workflow.'
            }
        ]
    }

    useEffect(() => {
        fetchMyContracts()
    }, [])

    const openUsageModal = async (contract) => {
        setUsageModal(contract);
        setAgentUrlInput(contract.agentUrl || '');
        setLoadingUsage(true);
        try {
            const token = localStorage.getItem('token');
            console.log("DEBUG openUsageModal contract:", contract);
            console.log("DEBUG openUsageModal token present:", !!token);
            const res = await fetch(`${API_BASE_URL}/api/user/usage-reports`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            console.log("DEBUG Daily Usage API response status:", res.status);
            console.log("DEBUG Daily Usage API response data:", data);
            setUsageLogs(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error('Failed to load usage reports:', err);
        } finally {
            setLoadingUsage(false);
        }
    };

    const handleSaveAgentUrl = async () => {
        try {
            const token = localStorage.getItem('token');
            await fetch(`${API_BASE_URL}/api/user/contracts/${usageModal._id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ agentUrl: agentUrlInput })
            });
            alert('Agent Webhook / Live URL saved successfully!');
            setUsageModal({ ...usageModal, agentUrl: agentUrlInput });
            fetchMyContracts();
        } catch (err) {
            console.error('Save URL error:', err);
        }
    };


    const handleSimulateUsage = async (agentName) => {
        try {
            const token = localStorage.getItem('token');
            await fetch(`${API_BASE_URL}/api/usage/log`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ id: usageModal._id, name: agentName })
            });
            alert(`Execution logged for agent "${agentName}"!`);
            openUsageModal(usageModal);
        } catch (err) {
            console.error('Simulation error:', err);
        }
    };


    const fetchMyContracts = async () => {
        try {
            const token = localStorage.getItem('token')
            const response = await fetch(`${API_BASE_URL}/api/user/contracts`, {
                headers: { 'Authorization': `Bearer ${token}` }
            })
            const data = await response.json()
            setContracts(Array.isArray(data) ? data : [])
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    const getStatusStyle = (status) => {
        switch (status) {
            case 'COMPLETED': return { background: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }
            case 'IN_PROGRESS': return { background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }
            case 'ASSIGNED': return { background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b' }
            case 'PENDING_USER': return { background: 'rgba(168, 85, 247, 0.1)', color: '#a855f7' }
            default: return { background: 'rgba(156, 163, 175, 0.1)', color: '#9ca3af' }
        }
    }

    const filteredContracts = contracts.filter(c => {
        if (filter === 'ACTIVE') return c.status !== 'COMPLETED' && c.status !== 'PENDING_USER';
        if (filter === 'PENDING') return c.status === 'PENDING_USER';
        return c.status === 'COMPLETED';
    })

    const handleAcceptProposal = async (id) => {
        const token = localStorage.getItem('token')
        const res = await fetch(`${API_BASE_URL}/api/user/contracts/${id}/accept`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        })
        if (res.ok) {
            alert('Proposal accepted!')
            fetchMyContracts()
        }
    }

    const handleRejectProposal = async (id) => {
        if (!window.confirm('Are you sure you want to reject this proposal?')) return
        const token = localStorage.getItem('token')
        const res = await fetch(`${API_BASE_URL}/api/user/contracts/${id}/reject`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        })
        if (res.ok) {
            alert('Proposal rejected!')
            fetchMyContracts()
        }
    }

    const handleSubmitReview = async (e) => {
        e.preventDefault()
        const token = localStorage.getItem('token')
        const res = await fetch(`${API_BASE_URL}/api/reviews`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({
                contractId: reviewModal._id,
                expertId: reviewModal.expertId,
                rating: reviewForm.rating,
                comment: reviewForm.comment
            })
        })
        if (res.ok) {
            alert('Review submitted successfully!')
            setReviewModal(null)
            setReviewForm({ rating: 5, comment: '' })
            fetchMyContracts()
        } else {
            const data = await res.json()
            alert(data.error || 'Failed to submit review')
        }
    }

    const openManageModal = (contract) => {
        setManageModal(contract)
        setManageForm({
            br_document: contract.br_document || '',
            tr_document: contract.tr_document || '',
            use_cases: contract.use_cases || '',
            quality_level: contract.quality_level || 'STANDARD',
            user_estimate: contract.user_estimate || ''
        })
    }

    const handleSaveDocuments = async (e) => {
        e.preventDefault()
        const token = localStorage.getItem('token')
        const res = await fetch(`${API_BASE_URL}/api/contracts/${manageModal._id}/documents`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({
                br_document: manageForm.br_document,
                tr_document: manageForm.tr_document,
                use_cases: manageForm.use_cases
            })
        })
        if (res.ok) {
            alert('Documents saved!')
            fetchMyContracts()
        }
    }

    const handleSaveQuality = async (e) => {
        e.preventDefault()
        const token = localStorage.getItem('token')
        const res = await fetch(`${API_BASE_URL}/api/contracts/${manageModal._id}/quality`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ quality_level: manageForm.quality_level })
        })
        if (res.ok) {
            alert('Quality level saved!')
            fetchMyContracts()
        }
    }

    const handleSaveEstimate = async (e) => {
        e.preventDefault()
        const token = localStorage.getItem('token')
        const res = await fetch(`${API_BASE_URL}/api/contracts/${manageModal._id}/estimate`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ user_estimate: manageForm.user_estimate })
        })
        if (res.ok) {
            alert('Your estimate saved!')
            fetchMyContracts()
            setManageModal(prev => ({ ...prev, user_estimate: manageForm.user_estimate }))
        }
    }

    const handleUploadDocument = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const type = prompt('Document Type (e.g. BR, TR, Use Case, User Stories):', 'BR');
        if (type === null) return;

        const formData = new FormData();
        formData.append('file', file);
        formData.append('docType', type);
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_BASE_URL}/api/contracts/${manageModal._id}/documents`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` },
            body: formData
        });

        if (res.ok) {
            alert('Document uploaded successfully!');
            fetchMyContracts();
            const data = await res.json();
            setManageModal(prev => ({
                ...prev,
                documents: [...(prev.documents || []), data.doc]
            }));
        } else {
            const errData = await res.json().catch(() => ({}));
            alert(`Upload failed: ${errData.error || 'Server error'}`);
        }
    }

    const handleRegisterProject = async (e) => {
        if (e) e.preventDefault()
        console.log('Registering project...', registerForm)

        try {
            const token = localStorage.getItem('token')
            if (!token) {
                alert('Session expired. Please login again.')
                return
            }

            const res = await fetch(`${API_BASE_URL}/api/register-project`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify(registerForm)
            })

            if (res.ok) {
                const data = await res.json()
                const newContractId = data.contractId

                // If there's a file to upload
                if (registerFile && newContractId) {
                    const formData = new FormData()
                    formData.append('file', registerFile)
                    formData.append('docType', registerDocType)
                    const uploadRes = await fetch(`${API_BASE_URL}/api/contracts/${newContractId}/documents`, {
                        method: 'POST',
                        headers: { 'Authorization': `Bearer ${token}` },
                        body: formData
                    })
                    if (!uploadRes.ok) {
                        console.error('Failed to upload initial document:', await uploadRes.json().catch(() => ({})))
                        alert('Project registered, but failed to upload initial document.')
                    }
                }

                alert('Project registered successfully for open bidding!')
                setRegisterModal(false)
                setRegisterForm({ targetName: '', targetType: 'AGENT', price: '', description: '' })
                setRegisterFile(null)
                setRegisterDocType('BR') // Reset doc type as well
                fetchMyContracts()
            } else {
                const errorData = await res.json().catch(() => ({}))
                alert(errorData.error || 'Failed to register project.')
            }
        } catch (err) {
            console.error('Registration error:', err)
            alert('An error occurred during registration. Please try again.')
        }
    }

    const getMultiplier = (level) => {
        switch (level) {
            case 'BASIC': return 1.0;
            case 'STANDARD': return 1.2;
            case 'HIGH': return 1.5;
            case 'PREMIUM': return 2.0;
            default: return 1.2;
        }
    }

    const calculateCost = (hours, level) => {
        if (!hours) return '-';
        const baseRate = 30; // $30/hr base rate
        const multiplier = getMultiplier(level);
        return `$${(hours * baseRate * multiplier).toFixed(2)}`;
    }

    return (
        <div className="container">
            <div className="hero" style={{ position: 'relative' }}>
                <h1>My <span className="gradient-text">Implementations</span></h1>
                <p>Track the progress of your AI agents and applications being built by specialists.</p>
                <button
                    className="btn-primary"
                    style={{ position: 'absolute', top: '20px', right: '20px', padding: '10px 20px' }}
                    onClick={() => setRegisterModal(true)}
                >
                    + Register New Project
                </button>
            </div>

            <div className="tab-container" style={{ marginBottom: '40px' }}>
                <button
                    onClick={() => setFilter('ACTIVE')}
                    className={`tab-btn ${filter === 'ACTIVE' ? 'active' : ''}`}
                >
                    Active Projects
                </button>
                <button
                    onClick={() => setFilter('COMPLETED')}
                    className={`tab-btn ${filter === 'COMPLETED' ? 'active' : ''}`}
                >
                    Implementation History
                </button>
                <button
                    onClick={() => setFilter('PENDING')}
                    className={`tab-btn ${filter === 'PENDING' ? 'active' : ''}`}
                    style={filter === 'PENDING' ? { background: 'linear-gradient(135deg, #a855f7 0%, #7e22ce 100%)', borderColor: 'rgba(168, 85, 247, 0.6)' } : {}}
                >
                    Project Proposals {contracts.filter(c => c.status === 'PENDING_USER').length > 0 && <span style={{ background: 'white', color: '#a855f7', padding: '2px 8px', borderRadius: '10px', fontSize: '10px', marginLeft: '5px', fontWeight: 'bold' }}>{contracts.filter(c => c.status === 'PENDING_USER').length}</span>}
                </button>
            </div>

            {loading ? <p style={{ textAlign: 'center' }}>Loading your implementation status...</p> : (
                <div style={{ maxWidth: '900px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {filteredContracts.map(contract => (
                        <div key={contract._id} className="glass-card" style={{ padding: '30px', display: 'flex', gap: '24px', alignItems: 'center' }}>
                            <div style={{ width: '60px', height: '60px', borderRadius: '16px', background: 'var(--bg-dark)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                {contract.targetType === 'AGENT' ? <BrainCircuit size={30} color="var(--primary)" /> : <Layout size={30} color="var(--secondary)" />}
                            </div>

                            <div style={{ flex: 1 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                                    <div className="stat-label" style={{ fontSize: '12px' }}>{contract.targetType}</div>
                                    <div style={{ padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold', ...getStatusStyle(contract.status) }}>
                                        {contract.status}
                                    </div>
                                </div>
                                <h3 style={{ margin: 0, fontSize: '20px' }}>{contract.targetName}</h3>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginTop: '15px', color: 'var(--text-muted)', fontSize: '14px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <UserCircle size={16} /> Expert: <span style={{ color: 'white' }}>{contract.expertName || 'Assigning soon...'}</span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <Clock size={16} /> {contract.status === 'COMPLETED' ? 'Finished:' : 'Requested:'} <span style={{ color: 'white' }}>{new Date(contract.status === 'COMPLETED' ? contract.updatedAt : contract.createdAt).toLocaleDateString()}</span>
                                    </div>
                                </div>
                            </div>

                            <div style={{ textAlign: 'right' }}>
                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>Price Model</div>
                                <div style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--primary)' }}>{contract.price || 'Market Rate'}</div>
                                <div style={{ marginTop: '15px', display: 'flex', gap: '8px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                                    {contract.agentUrl && (
                                        <a
                                            href={contract.agentUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            onClick={() => handleSimulateUsage(contract.targetName)}
                                            className="btn-primary"
                                            style={{ padding: '6px 12px', fontSize: '12px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#10b981' }}
                                        >
                                            🚀 Open Agent
                                        </a>
                                    )}
                                    <button
                                        className="nav-link"
                                        onClick={() => openUseCasesModal(contract)}
                                        style={{ padding: '6px 12px', fontSize: '12px', border: '1px solid #a855f7', color: '#c084fc', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '5px' }}
                                    >
                                        <BookOpen size={14} color="#c084fc" /> Use Cases
                                    </button>
                                    <button
                                        className="nav-link"
                                        onClick={() => openUsageModal(contract)}
                                        style={{ padding: '6px 12px', fontSize: '12px', border: '1px solid var(--primary)', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '5px' }}
                                    >
                                        <BarChart3 size={14} color="var(--primary)" /> Daily Usage
                                    </button>

                                    {contract.status === 'PENDING_USER' && (
                                        <>
                                            <button className="btn-primary" onClick={() => handleAcceptProposal(contract._id)} style={{ padding: '6px 12px', fontSize: '12px' }}>Accept</button>
                                            <button className="nav-link" onClick={() => handleRejectProposal(contract._id)} style={{ padding: '6px 12px', fontSize: '12px', color: '#ef4444' }}>Reject</button>
                                        </>
                                    )}
                                    {contract.status === 'COMPLETED' && (
                                        <>
                                            <button className="btn-primary" onClick={() => setReviewModal(contract)} style={{ padding: '6px 12px', fontSize: '12px', background: 'var(--secondary)' }}>Leave Review</button>
                                            <button className="nav-link" onClick={() => openManageModal(contract)} style={{ padding: '6px 12px', fontSize: '12px', border: '1px solid var(--primary)', borderRadius: '8px' }}>View Details</button>
                                        </>
                                    )}
                                    {contract.status !== 'COMPLETED' && contract.status !== 'PENDING_USER' && (
                                        <button className="nav-link" onClick={() => openManageModal(contract)} style={{ padding: '6px 12px', fontSize: '12px', border: '1px solid var(--primary)', borderRadius: '8px' }}>Manage / Details</button>
                                    )}
                                </div>

                            </div>
                        </div>
                    ))}

                    {filteredContracts.length === 0 && (
                        <div style={{ textAlign: 'center', padding: '100px 20px', opacity: 0.5 }}>
                            <Package size={80} style={{ marginBottom: '20px' }} />
                            <h3>No {filter.toLowerCase()} projects</h3>
                            <p>{filter === 'ACTIVE' ? 'Browse the marketplace to start a new implementation.' : 'Your completed projects will appear here.'}</p>
                        </div>
                    )}
                </div>
            )}

            {manageModal && (
                <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
                    <button onClick={() => { setManageModal(null); fetchMyContracts(); }} style={{ position: 'absolute', right: '20px', top: '20px', background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>
                        <Package size={24} style={{ transform: 'rotate(45deg)' }} />
                    </button>
                    <h2>Manage Project: <span className="gradient-text">{manageModal.targetName}</span></h2>

                    <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '30px', marginTop: '30px' }}>
                        <div>
                            <h3>Requirements & Documents</h3>
                            <form onSubmit={handleSaveDocuments}>
                                <div style={{ marginBottom: '15px' }}>
                                    <label className="stat-label">Business Requirements (BR)</label>
                                    <textarea className="glass-card" style={{ width: '100%', height: '80px', padding: '10px', marginTop: '5px', background: 'var(--bg-dark)', color: 'white' }} value={manageForm.br_document} onChange={e => setManageForm({ ...manageForm, br_document: e.target.value })} placeholder="Describe business needs" />
                                </div>
                                <div style={{ marginBottom: '15px' }}>
                                    <label className="stat-label">Technical Requirements (TR)</label>
                                    <textarea className="glass-card" style={{ width: '100%', height: '80px', padding: '10px', marginTop: '5px', background: 'var(--bg-dark)', color: 'white' }} value={manageForm.tr_document} onChange={e => setManageForm({ ...manageForm, tr_document: e.target.value })} placeholder="Describe technical specs" />
                                </div>
                                <div style={{ marginBottom: '15px' }}>
                                    <label className="stat-label">Use Cases</label>
                                    <textarea className="glass-card" style={{ width: '100%', height: '80px', padding: '10px', marginTop: '5px', background: 'var(--bg-dark)', color: 'white' }} value={manageForm.use_cases} onChange={e => setManageForm({ ...manageForm, use_cases: e.target.value })} placeholder="Describe use cases" />
                                </div>
                                <button type="submit" className="btn-primary" style={{ fontSize: '12px', padding: '8px 16px' }}>Save Documents</button>
                            </form>

                            <div style={{ marginTop: '30px', borderTop: '1px solid var(--glass-border)', paddingTop: '20px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                                    <h3 style={{ margin: 0, fontSize: '14px', color: 'var(--primary)', fontWeight: 'bold' }}>PROJECT ARTIFACTS (BR, TR, USE CASES)</h3>
                                    <label className="nav-link" style={{ cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                        <Plus size={14} /> Upload New
                                        <input type="file" style={{ display: 'none' }} onChange={handleUploadDocument} />
                                    </label>
                                </div>
                                <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '15px' }}>
                                    {manageModal.documents?.map((doc, idx) => (
                                        <a key={idx} href={`${API_BASE_URL}${doc.path}`} target="_blank" rel="noreferrer"
                                            style={{
                                                display: 'flex',
                                                flexDirection: 'column',
                                                alignItems: 'center',
                                                gap: '8px',
                                                padding: '15px',
                                                background: 'rgba(255,255,255,0.03)',
                                                borderRadius: '10px',
                                                textDecoration: 'none',
                                                color: 'inherit',
                                                border: '1px solid var(--glass-border)',
                                                textAlign: 'center'
                                            }}>
                                            <FileText size={24} color="var(--primary)" />
                                            <div style={{ width: '100%', overflow: 'hidden' }}>
                                                <div style={{ fontSize: '10px', fontWeight: 'bold', color: 'var(--primary)', marginBottom: '2px' }}>{doc.type}</div>
                                                <div style={{ fontSize: '11px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{doc.name}</div>
                                            </div>
                                        </a>
                                    ))}
                                    {(!manageModal.documents || manageModal.documents.length === 0) && (
                                        <div style={{ gridColumn: '1/-1', padding: '15px', textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', fontSize: '12px', opacity: 0.5 }}>
                                            No documents uploaded yet.
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div>
                            <h3>Estimations & Quality</h3>
                            <form onSubmit={handleSaveQuality} style={{ marginBottom: '20px', background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '8px' }}>
                                <label className="stat-label">Target Quality Level</label>
                                <div style={{ display: 'flex', gap: '10px', marginTop: '5px' }}>
                                    <select className="glass-card" style={{ flex: 1, padding: '10px', background: 'var(--bg-dark)', color: 'white' }} value={manageForm.quality_level} onChange={e => setManageForm({ ...manageForm, quality_level: e.target.value })}>
                                        <option value="BASIC">Basic (1.0x)</option>
                                        <option value="STANDARD">Standard (1.2x)</option>
                                        <option value="HIGH">High (1.5x)</option>
                                        <option value="PREMIUM">Premium (2.0x)</option>
                                    </select>
                                    <button type="submit" className="btn-primary" style={{ padding: '0 15px', fontSize: '12px' }}>Save</button>
                                </div>
                            </form>

                            <form onSubmit={handleSaveEstimate} style={{ marginBottom: '20px', background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '8px' }}>
                                <label className="stat-label">Your Estimated Hours</label>
                                <div style={{ display: 'flex', gap: '10px', marginTop: '5px' }}>
                                    <input type="number" className="glass-card" style={{ flex: 1, padding: '10px', background: 'var(--bg-dark)', color: 'white' }} value={manageForm.user_estimate} onChange={e => setManageForm({ ...manageForm, user_estimate: e.target.value })} placeholder="e.g. 10" />
                                    <button type="submit" className="nav-link" style={{ padding: '0 15px', fontSize: '12px', border: '1px solid var(--primary)', borderRadius: '8px' }}>Save</button>
                                </div>
                            </form>

                            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                <div className="glass-card" style={{ padding: '15px', textAlign: 'center', background: 'rgba(59, 130, 246, 0.1)' }}>
                                    <div className="stat-label" style={{ fontSize: '10px' }}>YOUR ESTIMATE</div>
                                    <h3 style={{ margin: '5px 0' }}>{manageModal.user_estimate || '-'} <span style={{ fontSize: '12px', opacity: 0.6 }}>hrs</span></h3>
                                    <div style={{ color: 'var(--primary)', fontSize: '12px' }}>{calculateCost(manageModal.user_estimate, manageModal.quality_level)}</div>
                                </div>
                                <div className="glass-card" style={{ padding: '15px', textAlign: 'center', background: 'rgba(16, 185, 129, 0.1)' }}>
                                    <div className="stat-label" style={{ fontSize: '10px' }}>LLM ESTIMATE</div>
                                    <h3 style={{ margin: '5px 0' }}>{manageModal.llm_estimate || '-'} <span style={{ fontSize: '12px', opacity: 0.6 }}>hrs</span></h3>
                                    <div style={{ color: '#10b981', fontSize: '12px' }}>{calculateCost(manageModal.llm_estimate, manageModal.quality_level)}</div>
                                </div>
                                <div className="glass-card" style={{ padding: '15px', textAlign: 'center', background: 'rgba(168, 85, 247, 0.1)' }}>
                                    <div className="stat-label" style={{ fontSize: '10px' }}>EXPERT ESTIMATE</div>
                                    <h3 style={{ margin: '5px 0' }}>{manageModal.expert_estimate || '-'} <span style={{ fontSize: '12px', opacity: 0.6 }}>hrs</span></h3>
                                    <div style={{ color: '#a855f7', fontSize: '12px' }}>{calculateCost(manageModal.expert_estimate, manageModal.quality_level)}</div>
                                </div>
                                <div className="glass-card" style={{ padding: '15px', textAlign: 'center', background: 'rgba(245, 158, 11, 0.1)' }}>
                                    <div className="stat-label" style={{ fontSize: '10px' }}>ADMIN ESTIMATE</div>
                                    <h3 style={{ margin: '5px 0' }}>{manageModal.admin_estimate || '-'} <span style={{ fontSize: '12px', opacity: 0.6 }}>hrs</span></h3>
                                    <div style={{ color: '#f59e0b', fontSize: '12px' }}>{calculateCost(manageModal.admin_estimate, manageModal.quality_level)}</div>
                                </div>
                            </div>
                            {manageModal.actual_hours && (
                                <div className="glass-card" style={{ padding: '15px', textAlign: 'center', background: 'rgba(239, 68, 68, 0.1)', marginTop: '10px', border: '1px solid #ef4444' }}>
                                    <div className="stat-label" style={{ fontSize: '12px', color: '#ef4444' }}>ACTUAL FINAL HOURS</div>
                                    <h3 style={{ margin: '5px 0', color: '#ef4444' }}>{manageModal.actual_hours} <span style={{ fontSize: '14px', opacity: 0.6 }}>hrs</span></h3>
                                    <div style={{ color: '#ef4444', fontSize: '14px', fontWeight: 'bold' }}>Final Cost: {calculateCost(manageModal.actual_hours, manageModal.quality_level)}</div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {registerModal && (
                <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
                    <div className="glass-card" style={{ maxWidth: '500px', width: '100%', padding: '40px', position: 'relative' }}>
                        <button onClick={() => setRegisterModal(false)} style={{ position: 'absolute', right: '20px', top: '20px', background: 'none', border: 'none', color: 'white', cursor: 'pointer', fontSize: '24px' }}>
                            &times;
                        </button>
                        <h2>Register New <span className="gradient-text">Project</span></h2>
                        <form onSubmit={handleRegisterProject} style={{ marginTop: '20px' }}>
                            <div style={{ marginBottom: '15px' }}>
                                <label className="stat-label">Project Name</label>
                                <input
                                    required
                                    className="glass-card"
                                    style={{ width: '100%', padding: '10px', marginTop: '5px', background: 'var(--bg-dark)', color: 'white' }}
                                    value={registerForm.targetName}
                                    onChange={e => setRegisterForm({ ...registerForm, targetName: e.target.value })}
                                    placeholder="e.g. Automated Invoice Processor"
                                />
                            </div>
                            <div style={{ marginBottom: '15px' }}>
                                <label className="stat-label">Project Type</label>
                                <select
                                    className="glass-card"
                                    style={{ width: '100%', padding: '10px', marginTop: '5px', background: 'var(--bg-dark)', color: 'white' }}
                                    value={registerForm.targetType}
                                    onChange={e => setRegisterForm({ ...registerForm, targetType: e.target.value })}
                                >
                                    <option value="APP">Application</option>
                                    <option value="AGENT">AI Agent</option>
                                    <option value="INTEGRATION">Integration</option>
                                </select>
                            </div>
                            <div style={{ marginBottom: '15px' }}>
                                <label className="stat-label">Target Budget (Optional)</label>
                                <input
                                    className="glass-card"
                                    style={{ width: '100%', padding: '10px', marginTop: '5px', background: 'var(--bg-dark)', color: 'white' }}
                                    value={registerForm.price}
                                    onChange={e => setRegisterForm({ ...registerForm, price: e.target.value })}
                                    placeholder="e.g. $500 - $1000"
                                />
                            </div>
                            <div style={{ marginBottom: '20px' }}>
                                <label className="stat-label">Description / Requirements</label>
                                <textarea
                                    required
                                    className="glass-card"
                                    style={{ width: '100%', height: '100px', padding: '10px', marginTop: '5px', background: 'var(--bg-dark)', color: 'white' }}
                                    value={registerForm.description}
                                    onChange={e => setRegisterForm({ ...registerForm, description: e.target.value })}
                                    placeholder="Briefly describe what you need built..."
                                />
                            </div>
                            <button
                                type="button"
                                className="btn-primary"
                                style={{ width: '100%', padding: '12px', cursor: 'pointer', pointerEvents: 'auto' }}
                                onClick={(e) => {
                                    console.log('Submit button clicked')
                                    handleRegisterProject(e)
                                }}
                            >
                                Submit to Expert Pool
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {usageModal && (
                <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
                    <div className="glass-card" style={{ maxWidth: '800px', width: '100%', padding: '35px', position: 'relative', maxHeight: '90vh', overflowY: 'auto' }}>
                        <button onClick={() => setUsageModal(null)} style={{ position: 'absolute', right: '20px', top: '20px', background: 'none', border: 'none', color: 'white', cursor: 'pointer', fontSize: '24px' }}>
                            &times;
                        </button>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                            <BarChart3 size={32} color="var(--primary)" />
                            <div>
                                <h2 style={{ margin: 0 }}>Daily Usage Analytics: <span className="gradient-text">{usageModal.targetName}</span></h2>
                                <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>Monitor daily active user launches and agent interaction activity.</p>
                            </div>
                        </div>

                        {/* Agent API / Webhook Endpoint Config */}
                        <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', marginBottom: '20px', border: '1px solid var(--glass-border)' }}>
                            <div style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--primary)', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span>🔗 Agent Webhook / Endpoint URL</span>
                                <span style={{ fontSize: '11px', color: usageModal.agentUrl ? '#10b981' : '#f59e0b' }}>
                                    {usageModal.agentUrl ? '✓ Connected' : '⚠️ Not Configured'}
                                </span>
                            </div>
                            <div style={{ display: 'flex', gap: '10px' }}>
                                <input
                                    className="glass-card"
                                    style={{ flex: 1, padding: '10px 14px', background: 'var(--bg-dark)', color: 'white', fontSize: '13px' }}
                                    placeholder="e.g. https://my-agent.com/api/scrape or http://localhost:8000/run"
                                    value={agentUrlInput}
                                    onChange={e => setAgentUrlInput(e.target.value)}
                                />
                                <button className="btn-primary" style={{ padding: '0 16px', fontSize: '12px' }} onClick={handleSaveAgentUrl}>
                                    Save URL
                                </button>
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px' }}>
                                Connect your live agent server URL. Launches from the platform will automatically invoke this endpoint and log telemetry into <code>AIA_AGENT_USAGE</code>.
                            </div>
                        </div>

                        {/* Telemetry How-it-works card */}
                        <div style={{ background: 'rgba(99, 102, 241, 0.05)', padding: '16px 20px', borderRadius: '12px', marginBottom: '25px', fontSize: '12px', border: '1px solid rgba(99, 102, 241, 0.15)' }}>
                            <div style={{ fontWeight: 'bold', color: 'white', marginBottom: '6px' }}>
                                💡 Why it said "No usage recorded" & How to track your members automatically:
                            </div>
                            <div style={{ color: 'var(--text-muted)', marginBottom: '8px', lineHeight: '1.5' }}>
                                Because <code>https://myblocks.in/manager/</code> runs externally, your website needs to report user visits to this dashboard. Choose one of the easy methods below:
                            </div>
                            <ul style={{ margin: '5px 0 0 15px', padding: 0, color: 'var(--text-muted)', lineHeight: '1.6' }}>
                                <li><strong>Option 1 (Auto 1-Line HTML Script Tag):</strong> Paste this 1-line script tag in your website HTML (<code>https://myblocks.in/manager/index.html</code>). Every member visit will be logged automatically:
                                    <pre style={{ background: 'rgba(0,0,0,0.6)', padding: '8px 12px', borderRadius: '6px', color: '#10b981', marginTop: '6px', overflowX: 'auto', fontSize: '11px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                        {`<script src="http://61.2.142.91:11461/api/telemetry.js?agent=${encodeURIComponent(usageModal.targetName)}"></script>`}
                                    </pre>
                                </li>
                                <li><strong>Option 2 (Python Scraper Telemetry):</strong> Call this endpoint whenever your Python scraper runs:
                                    <pre style={{ background: 'rgba(0,0,0,0.6)', padding: '8px 12px', borderRadius: '6px', color: '#3b82f6', marginTop: '6px', overflowX: 'auto', fontSize: '11px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                        {`import requests
requests.get("http://61.2.142.91:11461/api/usage/log?name=${encodeURIComponent(usageModal.targetName)}")`}
                                    </pre>
                                </li>
                            </ul>
                        </div>


                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', background: 'rgba(255,255,255,0.03)', padding: '14px 20px', borderRadius: '12px' }}>
                            <div>
                                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Daily Usage Metrics</div>
                                <div style={{ fontSize: '14px', color: 'white', fontWeight: '500' }}>Logged records for {usageModal.targetName}</div>
                            </div>
                            <button className="btn-primary" style={{ padding: '8px 16px', fontSize: '12px' }} onClick={() => handleSimulateUsage(usageModal.targetName)}>
                                + Log Test Run
                            </button>
                        </div>

                        {loadingUsage ? <p style={{ textAlign: 'center', padding: '40px' }}>Loading usage statistics...</p> : (
                            <div style={{ overflowX: 'auto', maxHeight: '250px', overflowY: 'auto' }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                    <thead>
                                        <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: 'var(--primary)', fontSize: '13px' }}>
                                            <th style={{ padding: '12px' }}>Date</th>
                                            <th style={{ padding: '12px' }}>Agent Name</th>
                                            <th style={{ padding: '12px' }}>Daily Executions</th>
                                            <th style={{ padding: '12px' }}>Active Users</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {usageLogs
                                            .filter(log => log.name && (
                                                log.name.toLowerCase().includes(usageModal.targetName.toLowerCase()) ||
                                                usageModal.targetName.toLowerCase().includes(log.name.toLowerCase()) ||
                                                (usageModal.targetName.toLowerCase().includes('scrap') && log.name.toLowerCase().includes('scrap'))
                                            ))
                                            .map((log, idx) => (
                                                <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '14px' }}>
                                                    <td style={{ padding: '12px' }}>{log.date}</td>
                                                    <td style={{ padding: '12px', fontWeight: 'bold' }}>{log.name}</td>
                                                    <td style={{ padding: '12px' }}>
                                                        <span style={{ background: 'rgba(99, 102, 241, 0.2)', color: 'var(--primary)', padding: '4px 12px', borderRadius: '12px', fontWeight: 'bold', fontSize: '12px' }}>
                                                            {log.count} launches
                                                        </span>
                                                    </td>
                                                    <td style={{ padding: '12px', color: '#10b981', fontWeight: 'bold' }}>
                                                        {log.active_users || 1} active user(s)
                                                    </td>
                                                </tr>
                                            ))}
                                        {usageLogs.filter(log => log.name && (
                                            log.name.toLowerCase().includes(usageModal.targetName.toLowerCase()) ||
                                            usageModal.targetName.toLowerCase().includes(log.name.toLowerCase()) ||
                                            (usageModal.targetName.toLowerCase().includes('scrap') && log.name.toLowerCase().includes('scrap'))
                                        )).length === 0 && (
                                                <tr>
                                                    <td colSpan="4" style={{ textAlign: 'center', padding: '30px', opacity: 0.7 }}>
                                                        <div>No usage recorded yet specifically for <strong>"{usageModal.targetName}"</strong> today.</div>
                                                        <div style={{ fontSize: '12px', marginTop: '6px', color: 'var(--primary)' }}>
                                                            Click <strong>"+ Log Test Run"</strong> above or connect your Agent Webhook URL to start tracking live usage!
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {useCasesModal && (
                <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
                    <div className="glass-card" style={{ maxWidth: '850px', width: '100%', padding: '35px', position: 'relative', maxHeight: '90vh', overflowY: 'auto' }}>
                        <button onClick={() => setUseCasesModal(null)} style={{ position: 'absolute', right: '20px', top: '20px', background: 'none', border: 'none', color: 'white', cursor: 'pointer', fontSize: '24px' }}>
                            &times;
                        </button>

                        {/* Modal Header */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '20px' }}>
                            <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(168, 85, 247, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(168, 85, 247, 0.3)' }}>
                                <BookOpen size={26} color="#c084fc" />
                            </div>
                            <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <h2 style={{ margin: 0, fontSize: '22px' }}>
                                        Agent Use Cases: <span className="gradient-text">{useCasesModal.targetName}</span>
                                    </h2>
                                    <span style={{ padding: '2px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold', background: 'rgba(99, 102, 241, 0.2)', color: '#818cf8', border: '1px solid rgba(99, 102, 241, 0.3)' }}>
                                        {useCasesModal.targetType || 'AGENT'}
                                    </span>
                                </div>
                                <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
                                    Comprehensive guide on how to leverage and execute use cases for this agent.
                                </p>
                            </div>
                        </div>

                        {/* Quick Action bar inside modal */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)', padding: '12px 18px', borderRadius: '12px', marginBottom: '25px', border: '1px solid var(--glass-border)', flexWrap: 'wrap', gap: '10px' }}>
                            <div style={{ fontSize: '13px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Sparkles size={16} color="#f59e0b" />
                                <span>Configured Webhook Endpoint: <strong style={{ color: 'white' }}>{useCasesModal.agentUrl || 'Not Configured Yet'}</strong></span>
                            </div>
                            <div style={{ display: 'flex', gap: '10px' }}>
                                {useCasesModal.agentUrl && (
                                    <a href={useCasesModal.agentUrl} target="_blank" rel="noreferrer" className="btn-primary" style={{ padding: '6px 14px', fontSize: '12px', background: '#10b981', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                        🚀 Open Agent
                                    </a>
                                )}
                                <button
                                    onClick={() => setIsEditingUseCases(!isEditingUseCases)}
                                    style={{ padding: '6px 14px', fontSize: '12px', borderRadius: '8px', border: '1px solid var(--primary)', background: isEditingUseCases ? 'var(--primary)' : 'transparent', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}
                                >
                                    <Edit3 size={14} /> {isEditingUseCases ? 'Close Editor' : 'Edit Custom Use Cases'}
                                </button>
                            </div>
                        </div>

                        {/* Inline Editor if active */}
                        {isEditingUseCases && (
                            <div style={{ background: 'rgba(168, 85, 247, 0.05)', padding: '20px', borderRadius: '12px', marginBottom: '25px', border: '1px solid rgba(168, 85, 247, 0.2)' }}>
                                <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#c084fc', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <Edit3 size={16} /> Define Specific Use Cases for {useCasesModal.targetName}
                                </div>
                                <textarea
                                    className="glass-card"
                                    style={{ width: '100%', height: '110px', padding: '12px', background: 'var(--bg-dark)', color: 'white', fontSize: '13px', lineHeight: '1.5', borderRadius: '8px' }}
                                    value={editingUseCases}
                                    onChange={e => setEditingUseCases(e.target.value)}
                                    placeholder="Describe your custom use cases, workflows, input formats, and target business outcomes for this agent..."
                                />
                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                                    <button className="nav-link" style={{ padding: '6px 14px', fontSize: '12px' }} onClick={() => setIsEditingUseCases(false)}>
                                        Cancel
                                    </button>
                                    <button className="btn-primary" style={{ padding: '6px 18px', fontSize: '12px', background: '#a855f7' }} onClick={handleSaveUseCases} disabled={savingUseCases}>
                                        {savingUseCases ? 'Saving...' : 'Save Use Cases'}
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Custom Defined Use Cases Section (if present) */}
                        {useCasesModal.use_cases && (
                            <div style={{ marginBottom: '25px' }}>
                                <h3 style={{ fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#c084fc', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <CheckCircle size={16} color="#10b981" /> Configured Project Use Cases
                                </h3>
                                <div style={{ background: 'rgba(255,255,255,0.03)', padding: '18px', borderRadius: '12px', border: '1px solid var(--glass-border)', whiteSpace: 'pre-wrap', lineHeight: '1.6', fontSize: '13px', color: 'rgba(255,255,255,0.9)' }}>
                                    {useCasesModal.use_cases}
                                </div>
                            </div>
                        )}

                        {/* Recommended Business Use Cases Section */}
                        <div style={{ marginBottom: '25px' }}>
                            <h3 style={{ fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--primary)', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Target size={16} color="var(--primary)" /> Recommended Agent Use Cases & Applications
                            </h3>
                            <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
                                {getAgentPresetUseCases(useCasesModal.targetName, useCasesModal.targetType).map((uc, idx) => (
                                    <div key={idx} className="glass-card" style={{ padding: '20px', borderRadius: '14px', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--glass-border)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                        <div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '16px', fontWeight: 'bold', color: 'white' }}>
                                                    <span>{uc.icon}</span> {uc.title}
                                                </div>
                                                <span style={{ fontSize: '10px', padding: '2px 8px', borderRadius: '10px', background: 'rgba(168, 85, 247, 0.15)', color: '#c084fc', fontWeight: 'bold' }}>
                                                    {uc.category}
                                                </span>
                                            </div>
                                            <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', lineHeight: '1.5', margin: '0 0 12px 0' }}>
                                                {uc.description}
                                            </p>
                                            <div style={{ fontSize: '11.5px', background: 'rgba(0,0,0,0.3)', padding: '10px 12px', borderRadius: '8px', marginBottom: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                                <div style={{ color: '#3b82f6', fontWeight: 'bold', marginBottom: '2px' }}>📥 Inputs / Triggers:</div>
                                                <div style={{ color: 'rgba(255,255,255,0.8)' }}>{uc.inputs}</div>
                                            </div>
                                            <div style={{ fontSize: '11.5px', background: 'rgba(0,0,0,0.3)', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                                <div style={{ color: '#10b981', fontWeight: 'bold', marginBottom: '2px' }}>📤 Outputs & Delivery:</div>
                                                <div style={{ color: 'rgba(255,255,255,0.8)' }}>{uc.outputs}</div>
                                            </div>
                                        </div>
                                        <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid rgba(255,255,255,0.05)', fontSize: '11.5px', color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            <Zap size={14} /> <strong>Business ROI:</strong> {uc.benefit}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* How to Execute Use Cases Guide */}
                        <div style={{ background: 'rgba(99, 102, 241, 0.05)', padding: '20px', borderRadius: '14px', border: '1px solid rgba(99, 102, 241, 0.15)', marginBottom: '15px' }}>
                            <h4 style={{ margin: '0 0 10px 0', fontSize: '13px', color: 'white', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                💡 How to Execute Use Cases for {useCasesModal.targetName}:
                            </h4>
                            <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', fontSize: '12px', color: 'var(--text-muted)' }}>
                                <div style={{ background: 'rgba(0,0,0,0.4)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                    <div style={{ color: '#818cf8', fontWeight: 'bold', marginBottom: '4px' }}>1. Connect Live URL</div>
                                    <div>Configure your live server/webhook URL in <strong>Daily Usage Analytics</strong>.</div>
                                </div>
                                <div style={{ background: 'rgba(0,0,0,0.4)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                    <div style={{ color: '#10b981', fontWeight: 'bold', marginBottom: '4px' }}>2. Trigger Execution</div>
                                    <div>Run your agent via direct web launch or automated python / script telemetry tag.</div>
                                </div>
                                <div style={{ background: 'rgba(0,0,0,0.4)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                    <div style={{ color: '#f59e0b', fontWeight: 'bold', marginBottom: '4px' }}>3. Track Telemetry</div>
                                    <div>Monitor active user launches and daily execution logs under <strong>Daily Usage</strong>.</div>
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                            <button
                                className="nav-link"
                                onClick={() => {
                                    const target = useCasesModal;
                                    setUseCasesModal(null);
                                    openUsageModal(target);
                                }}
                                style={{ padding: '8px 16px', fontSize: '12px', border: '1px solid var(--primary)', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}
                            >
                                <BarChart3 size={14} color="var(--primary)" /> View Daily Usage
                            </button>
                            <button className="btn-primary" style={{ padding: '8px 20px', fontSize: '12px' }} onClick={() => setUseCasesModal(null)}>
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    )
}

export default MyContracts

