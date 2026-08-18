import React, { useState, useEffect } from 'react'
import { Search, BrainCircuit, Layout, Users, Package, Clock, DollarSign, CheckCircle, Github, Award, Star, MessageSquare } from 'lucide-react'
import API_BASE_URL from '../config/api'

const Marketplace = ({ auth }) => {
    const [activeTab, setActiveTab] = useState('agents') // 'agents', 'apps', 'experts', 'history'
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')

    // Data states
    const [agents, setAgents] = useState([])
    const [apps, setApps] = useState([])
    const [experts, setExperts] = useState([])
    const [history, setHistory] = useState([])

    const [hireForm, setHireForm] = useState({ targetId: '' })
    const [categories, setCategories] = useState(['All'])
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
    const isAdmin = auth?.role === 'ADMIN' || localStorage.getItem('role') === 'ADMIN'

    useEffect(() => {
        fetchAllData()
    }, [])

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
    const fetchAllData = async () => {
        setLoading(true)
        try {
            const [agentsRes, expertsRes, appsRes, implementationsRes, catsRes] = await Promise.all([
                fetch(`${API_BASE_URL}/api/marketplace`).then(res => res.json()),
                fetch(`${API_BASE_URL}/api/experts`).then(res => res.json()),
                fetch(`${API_BASE_URL}/api/marketplace/apps`).then(res => res.json()),
                fetch(`${API_BASE_URL}/api/marketplace/implementations`).then(res => res.json()),
                fetch(`${API_BASE_URL}/api/categories`).then(res => res.json())
            ])

            setAgents(Array.isArray(agentsRes) ? agentsRes : [])
            setExperts(Array.isArray(expertsRes) ? expertsRes : [])
            setApps(Array.isArray(appsRes) ? appsRes : [])
            setHistory(Array.isArray(implementationsRes) ? implementationsRes : [])
            setAllCategories(Array.isArray(catsRes) ? catsRes : [])

            if (Array.isArray(catsRes)) {
                const cats = ['All', ...new Set(catsRes.map(c => `${c.MAIN_CATEGORY} - ${c.SUB_CATEGORY}`))]
                setCategories(cats)
            }
        } catch (err) {
            console.error('Marketplace fetch error:', err)
        } finally {
            setLoading(false)
        }
    }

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
        return matchesKeyword && matchesCategory;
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

            {/* Tab Navigation */}
            <div className="tab-container" style={{ display: 'flex', gap: '20px', marginBottom: '40px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                    onClick={() => { setActiveTab('agents'); setSearchTerm(''); }}
                    className={activeTab === 'agents' ? 'btn-primary' : 'nav-link'}
                    style={{ padding: '12px 24px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                    <BrainCircuit size={20} /> AI Agents
                </button>
                <button
                    onClick={() => { setActiveTab('apps'); setSearchTerm(''); }}
                    className={activeTab === 'apps' ? 'btn-primary' : 'nav-link'}
                    style={{ padding: '12px 24px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                    <Layout size={20} /> Free Apps
                </button>
                <button
                    onClick={() => { setActiveTab('experts'); setSearchTerm(''); }}
                    className={activeTab === 'experts' ? 'btn-primary' : 'nav-link'}
                    style={{ padding: '12px 24px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                    <Users size={20} /> Experts
                </button>
                <button
                    onClick={() => { setActiveTab('history'); setSearchTerm(''); }}
                    className={activeTab === 'history' ? 'btn-primary' : 'nav-link'}
                    style={{ padding: '12px 24px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                    <CheckCircle size={20} /> Success History
                </button>
                <button
                    onClick={() => { setActiveTab('job-roles'); setSearchTerm(''); }}
                    className={activeTab === 'job-roles' ? 'btn-primary' : 'nav-link'}
                    style={{ padding: '12px 24px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                    <Users size={20} /> Job Roles
                </button>
            </div>

            {/* Search Bar (Hide for history) */}
            {activeTab !== 'history' && (
                <div className="glass-card" style={{ padding: '24px', marginBottom: '40px', display: 'flex', gap: '20px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, position: 'relative', minWidth: '300px' }}>
                        <input
                            type="text"
                            className="glass-card"
                            style={{ width: '100%', padding: '16px 16px 16px 48px', background: 'var(--bg-dark)', color: 'white' }}
                            placeholder={`Search ${activeTab}...`}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        <Search size={20} style={{ position: 'absolute', left: '16px', top: '18px', opacity: 0.5 }} />
                    </div>

                    {activeTab === 'agents' && (
                        <div style={{ minWidth: '200px' }}>
                            <select
                                className="glass-card"
                                style={{ width: '100%', padding: '16px', background: 'var(--bg-dark)', color: 'white' }}
                                value={selectedCategory}
                                onChange={(e) => setSelectedCategory(e.target.value)}
                            >
                                {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                            </select>
                        </div>
                    )}
                </div>
            )}

            {loading ? <p style={{ textAlign: 'center' }}>Loading Marketplace contents...</p> : (
                <div className="grid">
                    {activeTab === 'agents' && filteredAgents.map(agent => (
                        <div key={agent.AIA_AGENT_ID} className="glass-card stat-card">
                            <div className="stat-label" style={{ marginBottom: '10px' }}>{agent.AIA_AGENT_TYPE}</div>
                            <h3>{agent.AIA_AGENT_NAME}</h3>
                            <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '15px' }}>{agent.FUNCTIONALITY_DESCRIPTION}</p>
                            {agent.creator_name && (
                                <div style={{ fontSize: '12px', color: 'var(--primary)', marginBottom: '15px', fontWeight: 'bold' }}>MADE BY: {agent.creator_name}</div>
                            )}
                            <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontWeight: 'bold', color: 'var(--primary)', fontSize: '18px' }}>${agent.TYPICAL_COST_PER_MONTH_USD}/mo</span>
                                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                                    {agent.CLIENT_COUNT > 0 && (
                                        <div style={{ fontSize: '12px', color: 'var(--primary)', background: 'rgba(52, 211, 153, 0.1)', padding: '4px 8px', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <Star size={12} fill="var(--primary)" /> {agent.CLIENT_COUNT}+ Users
                                        </div>
                                    )}
                                    <button className="btn-primary" style={{ padding: '8px 16px', fontSize: '14px' }} onClick={() => logUsage(agent, 'AGENT')}>Details</button>
                                </div>
                            </div>
                        </div>
                    ))}

                    {activeTab === 'apps' && filteredApps.map(app => (
                        <div key={app.ID} className="glass-card stat-card">
                            <div className="stat-label" style={{ marginBottom: '10px' }}>{app.MAIN_CATEGORY}</div>
                            <h3>{app.APP_NAME}</h3>
                            <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '15px' }}>{app.DESCRIPTION}</p>
                            {app.creator_name && (
                                <div style={{ fontSize: '12px', color: 'var(--secondary)', marginBottom: '15px', fontWeight: 'bold' }}>DEVELOPED BY: {app.creator_name}</div>
                            )}
                            <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <a href={app.GITHUB_LINK} target="_blank" rel="noreferrer" onClick={() => logUsage(app, 'APP')} className="btn-primary" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', fontSize: '14px', width: 'fit-content' }}>
                                    <Github size={16} /> View GitHub
                                </a>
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
        </div>
    )
}

export default Marketplace
