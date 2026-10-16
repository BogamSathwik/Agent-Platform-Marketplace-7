import React, { useState, useEffect } from 'react'
import { FileText, Clock, CheckCircle, AlertCircle, Plus, Users, Layout, Search, Save, X, Phone, Mail, MapPin, ArrowLeft, Edit2, Github, Globe, BrainCircuit, BarChart3, Star, IndianRupee, TrendingUp, GitBranch } from 'lucide-react'
import API_BASE_URL from '../config/api'
import OrchestrationChecker from '../components/OrchestrationChecker'

const AdminDashboard = () => {
    const [requests, setRequests] = useState([])
    const [categories, setCategories] = useState([])
    const [loading, setLoading] = useState(true)
    const [activeTab, setActiveTab] = useState('requests') // 'requests', 'search-app', 'search-vendor', 'add-app', 'add-vendor'
    const [selectedRequest, setSelectedRequest] = useState(null)

    // Form states
    const [appForm, setAppForm] = useState({ APP_NAME: '', DESCRIPTION: '', GITHUB_LINK: '', categoryId: '', VENDOR_NAME: '', clientCount: 0 })
    const [vendorForm, setVendorForm] = useState({ VEND_TITL: '', VEND_CATEGRY: '', VEND_DESC: '', phone: '', email: '', CITY: '', INDUSTRY_TYPE: '' })

    // Search states
    const [appSearch, setAppSearch] = useState('')
    const [appResults, setAppResults] = useState([])
    const [searchingApp, setSearchingApp] = useState(false)
    const [editingApp, setEditingApp] = useState(null)
    const [usageStats, setUsageStats] = useState([])

    const [vendorSearch, setVendorSearch] = useState('')
    const [vendorResults, setVendorResults] = useState([])
    const [searchingVendor, setSearchingVendor] = useState(false)
    const [editingVendor, setEditingVendor] = useState(null)

    // Expert states
    const [experts, setExperts] = useState([])
    const [expertForm, setExpertForm] = useState({ name: '', implementation_count: 0, projects_summary: '', avg_time: '', billing_info: '' })
    const [editingExpert, setEditingExpert] = useState(null)

    // Contract states
    const [contracts, setContracts] = useState([])
    const [editingContract, setEditingContract] = useState(null)
    const [contractFilter, setContractFilter] = useState('ALL') // 'ALL', 'PENDING', 'IN_PROGRESS', 'COMPLETED'
    const [contractForm, setContractForm] = useState({
        userEmail: '', expertId: '', expertName: '',
        targetType: 'AGENT', targetName: '', price: '',
        ai_estimate_hours: '', expert_initial_estimate_hours: '', pm_estimate_hours: ''
    })
    const [createFile, setCreateFile] = useState(null)
    const [createDocType, setCreateDocType] = useState('BR')

    // Job Roles states
    const [jobRoles, setJobRoles] = useState([])
    const [selectedJobCategory, setSelectedJobCategory] = useState(null)
    const [editingRole, setEditingRole] = useState(null)
    const [showRoleModal, setShowRoleModal] = useState(false)
    const [roleForm, setRoleForm] = useState({ role_name: '', department: 'Operations', manual_hours_per_week: 40, average_monthly_salary_inr: 30000, manual_tasks: '' })
    const [revenueAssumptions, setRevenueAssumptions] = useState(null)
    const [saveAssumptionsSuccess, setSaveAssumptionsSuccess] = useState('')
    const [assumptionsLoading, setAssumptionsLoading] = useState(false)

    useEffect(() => {
        fetchRequests()
        fetchCategories()
        fetchExperts()
        fetchContracts()
    }, [])

    const fetchContracts = async () => {
        try {
            const token = localStorage.getItem('token')
            const res = await fetch(`${API_BASE_URL}/api/admin/contracts`, {
                headers: { 'Authorization': `Bearer ${token}` }
            })
            const data = await res.json()
            setContracts(Array.isArray(data) ? data : [])
        } catch (err) { console.error(err) }
    }

    const handleUpdateContract = async (e) => {
        e.preventDefault()
        const token = localStorage.getItem('token')
        const response = await fetch(`${API_BASE_URL}/api/admin/contracts/${editingContract._id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(editingContract)
        })
        if (response.ok) {
            alert('Contract updated successfully!')
            setEditingContract(null)
            fetchContracts()
        }
    }

    const fetchExperts = async () => {
        try {
            const res = await fetch(`${API_BASE_URL}/api/experts`)
            const data = await res.json()
            setExperts(data)
        } catch (err) { console.error(err) }
    }

    const handleAddExpert = async (e) => {
        e.preventDefault()
        const token = localStorage.getItem('token')
        const response = await fetch(`${API_BASE_URL}/api/admin/experts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(expertForm)
        })
        if (response.ok) {
            alert('Expert added successfully!')
            setExpertForm({ name: '', implementation_count: 0, projects_summary: '', avg_time: '', billing_info: '' })
            fetchExperts()
            setActiveTab('manage-experts')
        }
    }

    const handleUpdateExpert = async (e) => {
        e.preventDefault()
        const token = localStorage.getItem('token')
        const response = await fetch(`${API_BASE_URL}/api/admin/experts/${editingExpert._id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(editingExpert)
        })
        if (response.ok) {
            alert('Expert updated successfully!')
            setEditingExpert(null)
            fetchExperts()
        }
    }

    const handleApproveStep = async (expertId, step, approved, projectIndex = null) => {
        try {
            const token = localStorage.getItem('token')
            const res = await fetch(`${API_BASE_URL}/api/admin/experts/${expertId}/approve-step`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ step, approved, projectIndex })
            })
            if (res.ok) fetchExperts()
        } catch (err) { console.error(err) }
    }

    const handleCreateContract = async (e) => {
        e.preventDefault()
        const token = localStorage.getItem('token')
        const response = await fetch(`${API_BASE_URL}/api/admin/contracts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(contractForm)
        })
        if (response.ok) {
            const data = await response.json()
            const newContractId = data._id

            // If there's a file to upload
            if (createFile && newContractId) {
                const formData = new FormData()
                formData.append('file', createFile)
                formData.append('docType', createDocType)
                await fetch(`${API_BASE_URL}/api/contracts/${newContractId}/documents`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}` },
                    body: formData
                })
            }

            alert('Manual contract created successfully!')
            setContractForm({ userEmail: '', expertId: '', expertName: '', targetType: 'AGENT', targetName: '', price: '', ai_estimate_hours: '', expert_initial_estimate_hours: '', pm_estimate_hours: '' })
            setCreateFile(null)
            setCreateDocType('BR')
            fetchContracts()
            setActiveTab('manage-contracts')
        } else {
            alert('Failed to create project.')
        }
    }

    const fetchRequests = async () => {
        try {
            const token = localStorage.getItem('token')
            const response = await fetch(`${API_BASE_URL}/api/admin/requests`, {
                headers: { 'Authorization': `Bearer ${token}` }
            })
            const data = await response.json()
            setRequests(data)
            setLoading(false)
        } catch (err) {
            console.error(err)
            setLoading(false)
        }
    }

    const fetchCategories = async () => {
        const response = await fetch(`${API_BASE_URL}/api/categories`)
        const data = await response.json()
        setCategories(data)
    }

    const fetchUsageStats = async () => {
        try {
            const token = localStorage.getItem('token')
            const response = await fetch(`${API_BASE_URL}/api/admin/usage-reports`, {
                headers: { 'Authorization': `Bearer ${token}` }
            })
            const data = await response.json()
            setUsageStats(data)
        } catch (err) { console.error(err) }
    }

    const fetchRevenueAssumptions = async () => {
        setAssumptionsLoading(true)
        try {
            const res = await fetch(`${API_BASE_URL}/api/admin/revenue-assumptions`)
            const data = await res.json()
            setRevenueAssumptions(data)
        } catch (err) {
            console.error('Failed to fetch revenue assumptions:', err)
        } finally {
            setAssumptionsLoading(false)
        }
    }

    const handleSaveRevenueAssumptions = async (e) => {
        if (e) e.preventDefault()
        setSaveAssumptionsSuccess('')
        try {
            const token = localStorage.getItem('token')
            const res = await fetch(`${API_BASE_URL}/api/admin/revenue-assumptions`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(revenueAssumptions)
            })
            if (res.ok) {
                setSaveAssumptionsSuccess('Revenue assumptions successfully saved!')
                setTimeout(() => setSaveAssumptionsSuccess(''), 4000)
            } else {
                alert('Failed to save revenue assumptions')
            }
        } catch (err) {
            console.error('Failed to save revenue assumptions:', err)
        }
    }

    const fetchJobRoles = async (categoryId) => {
        const res = await fetch(`${API_BASE_URL}/api/categories/${categoryId}/job-roles`)
        const data = await res.json()
        setJobRoles(data)
    }

    const handleDeleteRole = async (id) => {
        if (!window.confirm('Are you sure you want to delete this job role?')) return
        const token = localStorage.getItem('token')
        const res = await fetch(`${API_BASE_URL}/api/admin/job-roles/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        })
        if (res.ok) {
            alert('Role deleted')
            fetchJobRoles(selectedJobCategory.ID)
        }
    }

    const handleSaveRole = async (e) => {
        e.preventDefault()
        const token = localStorage.getItem('token')
        const url = editingRole
            ? `${API_BASE_URL}/api/admin/job-roles/${editingRole.job_role_id}`
            : `${API_BASE_URL}/api/job-roles`

        const response = await fetch(url, {
            method: editingRole ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({
                ...roleForm,
                categoryId: selectedJobCategory.ID,
                manual_tasks: typeof roleForm.manual_tasks === 'string' ? roleForm.manual_tasks.split(',').map(t => t.trim()) : roleForm.manual_tasks
            })
        })

        if (response.ok) {
            alert(editingRole ? 'Role updated' : 'Role added')
            setShowRoleModal(false)
            setEditingRole(null)
            fetchJobRoles(selectedJobCategory.ID)
        } else {
            const data = await response.json()
            alert(data.error || 'Operation failed')
        }
    }

    const handleAddApp = async (e) => {
        e.preventDefault()
        const token = localStorage.getItem('token')
        const response = await fetch(`${API_BASE_URL}/api/admin/applications`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(appForm)
        })
        if (response.ok) {
            alert('Application added successfully!')
            setAppForm({ APP_NAME: '', DESCRIPTION: '', GITHUB_LINK: '', categoryId: '' })
            if (activeTab === 'add-app') setActiveTab('search-app')
        }
    }

    const handleAppSearch = async (e) => {
        if (e) e.preventDefault()
        setSearchingApp(true)
        try {
            const token = localStorage.getItem('token')
            const response = await fetch(`${API_BASE_URL}/api/admin/applications/search?q=${encodeURIComponent(appSearch)}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            })
            const data = await response.json()
            setAppResults(data)
        } catch (err) {
            console.error(err)
        } finally {
            setSearchingApp(false)
        }
    }

    const handleUpdateApp = async (e) => {
        e.preventDefault()
        const token = localStorage.getItem('token')
        const response = await fetch(`${API_BASE_URL}/api/admin/applications/${editingApp.ID}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(editingApp)
        })
        if (response.ok) {
            alert('Application updated successfully!')
            setEditingApp(null)
            handleAppSearch() // Refresh list
        }
    }

    const handleAddVendor = async (e) => {
        e.preventDefault()
        const token = localStorage.getItem('token')
        const response = await fetch(`${API_BASE_URL}/api/admin/vendors`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(vendorForm)
        })
        if (response.ok) {
            alert('Vendor added to MongoDB successfully!')
            setVendorForm({ VEND_TITL: '', VEND_CATEGRY: '', VEND_DESC: '', phone: '', email: '', CITY: '', INDUSTRY_TYPE: '' })
        }
    }

    const handleVendorSearch = async (e) => {
        if (e) e.preventDefault()
        if (!vendorSearch.trim()) return
        setSearchingVendor(true)
        try {
            const token = localStorage.getItem('token')
            const response = await fetch(`${API_BASE_URL}/api/admin/vendors/search?q=${encodeURIComponent(vendorSearch)}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            })
            const data = await response.json()
            setVendorResults(data)
        } catch (err) {
            console.error(err)
        } finally {
            setSearchingVendor(false)
        }
    }

    const handleUpdateVendor = async (e) => {
        e.preventDefault()
        const token = localStorage.getItem('token')
        const response = await fetch(`${API_BASE_URL}/api/admin/vendors/${editingVendor._id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(editingVendor)
        })
        if (response.ok) {
            alert('Vendor updated successfully!')
            setEditingVendor(null)
            handleVendorSearch() // Refresh list
        }
    }

    const getStatusIcon = (status) => {
        switch (status) {
            case 'COMPLETED': return <CheckCircle size={16} color="#10b981" />
            case 'PENDING': return <Clock size={16} color="#f59e0b" />
            default: return <AlertCircle size={16} color="#ef4444" />
        }
    }

    return (
        <div className="container">
            <div className="hero">
                <h1>Admin <span className="gradient-text">Console</span></h1>
                <p>Manage app requests, track implementation projects, and search cloud vendor data.</p>
            </div>

            <div className="tab-container" style={{ display: 'flex', gap: '10px', marginBottom: '40px', flexWrap: 'wrap' }}>
                <button
                    className={activeTab === 'requests' ? 'btn-primary' : 'nav-link'}
                    onClick={() => setActiveTab('requests')}
                    style={{ backgroundColor: activeTab === 'requests' ? 'var(--primary)' : 'rgba(255,255,255,0.05)', padding: '12px 24px', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                    <FileText size={18} /> User Requests
                </button>
                <button
                    className={activeTab === 'search-app' ? 'btn-primary' : 'nav-link'}
                    onClick={() => setActiveTab('search-app')}
                    style={{ backgroundColor: activeTab === 'search-app' ? 'var(--primary)' : 'rgba(255,255,255,0.05)', padding: '12px 24px', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                    <Layout size={18} /> Manage Apps
                </button>
                <button
                    className={activeTab === 'search-vendor' ? 'btn-primary' : 'nav-link'}
                    onClick={() => setActiveTab('search-vendor')}
                    style={{ backgroundColor: activeTab === 'search-vendor' ? 'var(--primary)' : 'rgba(255,255,255,0.05)', padding: '12px 24px', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                    <Search size={18} /> Manage Vendors
                </button>
                <button
                    className={activeTab === 'manage-experts' ? 'btn-primary' : 'nav-link'}
                    onClick={() => setActiveTab('manage-experts')}
                    style={{ backgroundColor: activeTab === 'manage-experts' ? 'var(--primary)' : 'rgba(255,255,255,0.05)', padding: '12px 24px', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                    <Users size={18} /> Manage Experts
                </button>
                <button
                    className={activeTab === 'manage-contracts' ? 'btn-primary' : 'nav-link'}
                    onClick={() => setActiveTab('manage-contracts')}
                    style={{ backgroundColor: activeTab === 'manage-contracts' ? 'var(--primary)' : 'rgba(255,255,255,0.05)', padding: '12px 24px', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                    <CheckCircle size={18} /> Manage Projects
                </button>
                <button
                    className={activeTab === 'track-hours' ? 'btn-primary' : 'nav-link'}
                    onClick={() => setActiveTab('track-hours')}
                    style={{ backgroundColor: activeTab === 'track-hours' ? 'var(--primary)' : 'rgba(255,255,255,0.05)', padding: '12px 24px', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                    <Clock size={18} /> Project Tracking & Hours
                </button>
                <button
                    className={activeTab === 'manage-job-roles' ? 'btn-primary' : 'nav-link'}
                    onClick={() => setActiveTab('manage-job-roles')}
                    style={{ backgroundColor: activeTab === 'manage-job-roles' ? 'var(--primary)' : 'rgba(255,255,255,0.05)', padding: '12px 24px', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                    <BrainCircuit size={18} /> Manage Job Roles
                </button>
                <button
                    className={activeTab === 'usage-reports' ? 'btn-primary' : 'nav-link'}
                    onClick={() => { setActiveTab('usage-reports'); fetchUsageStats(); }}
                    style={{ backgroundColor: activeTab === 'usage-reports' ? 'var(--primary)' : 'rgba(255,255,255,0.05)', padding: '12px 24px', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                    <BarChart3 size={18} /> Usage Reports
                </button>
                <button
                    className={activeTab === 'revenue-assumptions' ? 'btn-primary' : 'nav-link'}
                    onClick={() => { setActiveTab('revenue-assumptions'); fetchRevenueAssumptions(); }}
                    style={{ backgroundColor: activeTab === 'revenue-assumptions' ? 'var(--primary)' : 'rgba(255,255,255,0.05)', padding: '12px 24px', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                    <IndianRupee size={18} /> Revenue Assumptions
                </button>
                <button
                    className={activeTab === 'workflow-orchestrator' ? 'btn-primary' : 'nav-link'}
                    onClick={() => setActiveTab('workflow-orchestrator')}
                    style={{ backgroundColor: activeTab === 'workflow-orchestrator' ? 'var(--primary)' : 'rgba(255,255,255,0.05)', padding: '12px 24px', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                    <GitBranch size={18} /> Workflow Orchestrator
                </button>
            </div>

            {activeTab === 'requests' && (
                <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '40px' }}>
                    <div className="glass-card" style={{ padding: '24px' }}>
                        <h2 style={{ marginBottom: '20px' }}>Submitted Features</h2>
                        {loading ? <p>Loading requests...</p> : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {requests.map(req => (
                                    <div
                                        key={req.AIA_TASK_ID}
                                        className="glass-card"
                                        style={{
                                            padding: '16px',
                                            cursor: 'pointer',
                                            borderLeft: selectedRequest?.AIA_TASK_ID === req.AIA_TASK_ID ? '4px solid var(--primary)' : 'none',
                                            background: selectedRequest?.AIA_TASK_ID === req.AIA_TASK_ID ? 'rgba(99, 102, 241, 0.1)' : 'var(--card-bg)'
                                        }}
                                        onClick={() => setSelectedRequest(req)}
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <div className="stat-label" style={{ fontSize: '12px' }}>{req.MAIN_CATEGORY}</div>
                                            {getStatusIcon(req.AIA_STATUS)}
                                        </div>
                                        <h3 style={{ fontSize: '16px', margin: '4px 0' }}>{req.AIA_TASK_NAME}</h3>
                                        <p style={{ fontSize: '13px', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{req.AIA_TASK_DESCRIPTION}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="glass-card" style={{ padding: '32px', minHeight: '600px' }}>
                        {selectedRequest ? (
                            <div>
                                <div className="stat-label" style={{ marginBottom: '8px' }}>Category: {selectedRequest.MAIN_CATEGORY}</div>
                                <h2>{selectedRequest.AIA_TASK_NAME}</h2>
                                <div style={{ marginTop: '24px' }}>
                                    <h3>Description</h3>
                                    <p style={{ color: 'var(--text-muted)', marginTop: '8px', lineHeight: '1.6' }}>{selectedRequest.AIA_TASK_DESCRIPTION}</p>
                                </div>

                                <div style={{ marginTop: '32px' }}>
                                    <h3>Generated BRD</h3>
                                    <div className="glass-card" style={{ padding: '20px', background: 'var(--bg-dark)', marginTop: '12px', overflowY: 'auto', maxHeight: '400px', fontSize: '14px', whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
                                        {selectedRequest.LLM_RESPONSE_TASK_DETAILS_JSON}
                                    </div>
                                </div>

                                <div style={{ marginTop: '40px', display: 'flex', gap: '16px' }}>
                                    <button className="btn-primary" onClick={() => {
                                        setAppForm({
                                            APP_NAME: selectedRequest.AIA_TASK_NAME,
                                            DESCRIPTION: selectedRequest.AIA_TASK_DESCRIPTION,
                                            GITHUB_LINK: '',
                                            categoryId: selectedRequest.MODULE_ID
                                        });
                                        setActiveTab('add-app');
                                    }}>Approve & Create App</button>
                                    <button className="btn-primary" style={{ background: '#374151' }}>Mark as Spam</button>
                                </div>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100%', color: 'var(--text-muted)' }}>
                                <FileText size={64} style={{ marginBottom: '20px', opacity: 0.3 }} />
                                <p>Select a request from the list to view details</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {activeTab === 'search-app' && (
                <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
                    {editingApp ? (
                        <div className="glass-card" style={{ padding: '40px' }}>
                            <button className="nav-link" onClick={() => setEditingApp(null)} style={{ display: 'flex', alignItems: 'center', marginBottom: '20px', background: 'none', border: 'none' }}>
                                <ArrowLeft size={16} style={{ marginRight: '8px' }} /> Back to Apps
                            </button>
                            <h2>Edit Application Details</h2>
                            <form onSubmit={handleUpdateApp} style={{ marginTop: '30px' }}>
                                <div className="grid">
                                    <div style={{ marginBottom: '20px' }}>
                                        <label className="stat-label">App Name</label>
                                        <input
                                            className="glass-card"
                                            style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                            value={editingApp.APP_NAME}
                                            onChange={e => setEditingApp({ ...editingApp, APP_NAME: e.target.value })}
                                            required
                                        />
                                    </div>
                                    <div style={{ marginBottom: '20px' }}>
                                        <label className="stat-label">Category</label>
                                        <select
                                            className="glass-card"
                                            style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                            value={editingApp.categoryId || ''}
                                            onChange={e => setEditingApp({ ...editingApp, categoryId: e.target.value })}
                                            required
                                        >
                                            <option value="">Select Category</option>
                                            {categories.map(c => <option key={c.ID} value={c.ID}>{c.MAIN_CATEGORY} - {c.SUB_CATEGORY}</option>)}
                                        </select>
                                    </div>
                                </div>
                                <div className="grid">
                                    <div style={{ marginBottom: '20px' }}>
                                        <label className="stat-label">GitHub Link</label>
                                        <input
                                            className="glass-card"
                                            style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                            value={editingApp.GITHUB_LINK}
                                            onChange={e => setEditingApp({ ...editingApp, GITHUB_LINK: e.target.value })}
                                        />
                                    </div>
                                    <div style={{ marginBottom: '20px' }}>
                                        <label className="stat-label">Client Count (Historical)</label>
                                        <input
                                            type="number"
                                            className="glass-card"
                                            style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                            value={editingApp.CLIENT_COUNT || 0}
                                            onChange={e => setEditingApp({ ...editingApp, CLIENT_COUNT: e.target.value })}
                                        />
                                    </div>
                                </div>
                                <div style={{ marginBottom: '20px' }}>
                                    <label className="stat-label">Developer (Expert)</label>
                                    <select
                                        className="glass-card"
                                        style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                        value={editingApp.VENDOR_NAME || ''}
                                        onChange={e => setEditingApp({ ...editingApp, VENDOR_NAME: e.target.value })}
                                    >
                                        <option value="">Select Expert</option>
                                        {experts.map(exp => <option key={exp._id} value={exp.name}>{exp.name}</option>)}
                                    </select>
                                </div>
                                <div style={{ marginBottom: '30px' }}>
                                    <label className="stat-label">Description</label>
                                    <textarea
                                        className="glass-card"
                                        style={{ width: '100%', height: '150px', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                        value={editingApp.DESCRIPTION}
                                        onChange={e => setEditingApp({ ...editingApp, DESCRIPTION: e.target.value })}
                                        required
                                    />
                                </div>
                                <button className="btn-primary" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                                    <Save size={18} /> Update Application
                                </button>
                            </form>
                        </div>
                    ) : (
                        <>
                            <div className="glass-card" style={{ padding: '24px 28px', marginBottom: '30px' }}>
                                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                                    <div style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center' }}>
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
                                            placeholder="Search Applications by name or description..."
                                            value={appSearch}
                                            onChange={e => setAppSearch(e.target.value)}
                                            onKeyPress={e => e.key === 'Enter' && handleAppSearch()}
                                        />
                                    </div>
                                    <button
                                        className="btn-primary"
                                        onClick={handleAppSearch}
                                        disabled={searchingApp}
                                        style={{
                                            flexShrink: 0,
                                            whiteSpace: 'nowrap',
                                            height: '50px',
                                            padding: '0 24px',
                                            borderRadius: '12px',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '8px',
                                            fontSize: '14px',
                                            fontWeight: '600'
                                        }}
                                    >
                                        <Search size={16} />
                                        {searchingApp ? 'Searching...' : 'Search'}
                                    </button>
                                    <button
                                        className="btn-primary"
                                        style={{
                                            background: 'var(--secondary)',
                                            flexShrink: 0,
                                            whiteSpace: 'nowrap',
                                            height: '50px',
                                            padding: '0 20px',
                                            borderRadius: '12px',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '8px',
                                            fontSize: '14px',
                                            fontWeight: '600'
                                        }}
                                        onClick={() => {
                                            setAppForm({ APP_NAME: '', DESCRIPTION: '', GITHUB_LINK: '', categoryId: '' });
                                            setActiveTab('add-app');
                                        }}
                                    >
                                        <Plus size={18} /> New
                                    </button>
                                </div>
                            </div>

                            <div className="grid">
                                {appResults.map(app => (
                                    <div key={app.ID} className="glass-card stat-card" style={{ padding: '24px', cursor: 'pointer' }} onClick={() => setEditingApp(app)}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                            <div className="stat-label">{app.MAIN_CATEGORY}</div>
                                            <Edit2 size={16} style={{ opacity: 0.5 }} />
                                        </div>
                                        <h3 style={{ margin: '10px 0' }}>{app.APP_NAME}</h3>
                                        <p style={{ fontSize: '14px', color: 'var(--text-muted)', marginBottom: '16px' }}>{app.DESCRIPTION.substring(0, 100)}...</p>
                                        <div style={{ marginTop: 'auto', display: 'flex', gap: '12px', color: 'var(--primary)' }}>
                                            {app.GITHUB_LINK && <Github size={16} />}
                                            <Globe size={16} />
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {appResults.length === 0 && !searchingApp && appSearch && (
                                <div style={{ textAlign: 'center', padding: '60px' }}>
                                    <Layout size={48} style={{ opacity: 0.2, margin: '0 auto 20px' }} />
                                    <p style={{ color: 'var(--text-muted)' }}>No applications found matching "{appSearch}"</p>
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}

            {activeTab === 'add-app' && (
                <div className="glass-card" style={{ maxWidth: '800px', margin: '0 auto', padding: '40px' }}>
                    <button className="nav-link" onClick={() => setActiveTab('search-app')} style={{ display: 'flex', alignItems: 'center', marginBottom: '20px', background: 'none', border: 'none' }}>
                        <ArrowLeft size={16} style={{ marginRight: '8px' }} /> Back to Search
                    </button>
                    <h2>Add Official Application (MySQL)</h2>
                    <form onSubmit={handleAddApp} style={{ marginTop: '30px' }}>
                        <div className="grid">
                            <div style={{ marginBottom: '20px' }}>
                                <label className="stat-label">App Name</label>
                                <input
                                    className="glass-card"
                                    style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                    value={appForm.APP_NAME}
                                    onChange={e => setAppForm({ ...appForm, APP_NAME: e.target.value })}
                                    required
                                />
                            </div>
                            <div style={{ marginBottom: '20px' }}>
                                <label className="stat-label">Category</label>
                                <select
                                    className="glass-card"
                                    style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                    value={appForm.categoryId}
                                    onChange={e => setAppForm({ ...appForm, categoryId: e.target.value })}
                                    required
                                >
                                    <option value="">Select Category</option>
                                    {categories.map(c => <option key={c.ID} value={c.ID}>{c.MAIN_CATEGORY} - {c.SUB_CATEGORY}</option>)}
                                </select>
                            </div>
                        </div>
                        <div className="grid">
                            <div style={{ marginBottom: '20px' }}>
                                <label className="stat-label">GitHub Link</label>
                                <input
                                    className="glass-card"
                                    style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                    value={appForm.GITHUB_LINK}
                                    onChange={e => setAppForm({ ...appForm, GITHUB_LINK: e.target.value })}
                                />
                            </div>
                            <div style={{ marginBottom: '20px' }}>
                                <label className="stat-label">Client Count (Historical)</label>
                                <input
                                    type="number"
                                    className="glass-card"
                                    style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                    value={appForm.clientCount}
                                    onChange={e => setAppForm({ ...appForm, clientCount: e.target.value })}
                                />
                            </div>
                        </div>
                        <div style={{ marginBottom: '20px' }}>
                            <label className="stat-label">Developer (Expert)</label>
                            <select
                                className="glass-card"
                                style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                value={appForm.VENDOR_NAME}
                                onChange={e => setAppForm({ ...appForm, VENDOR_NAME: e.target.value })}
                            >
                                <option value="">Select Expert</option>
                                {experts.map(exp => <option key={exp._id} value={exp.name}>{exp.name}</option>)}
                            </select>
                        </div>
                        <div style={{ marginBottom: '30px' }}>
                            <label className="stat-label">Description</label>
                            <textarea
                                className="glass-card"
                                style={{ width: '100%', height: '150px', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                value={appForm.DESCRIPTION}
                                onChange={e => setAppForm({ ...appForm, DESCRIPTION: e.target.value })}
                                required
                            />
                        </div>
                        <button className="btn-primary" style={{ width: '100%' }}>Create Application</button>
                    </form>
                </div>
            )}

            {
                activeTab === 'search-vendor' && (
                    <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
                        {editingVendor ? (
                            <div className="glass-card" style={{ padding: '40px' }}>
                                <button className="nav-link" onClick={() => setEditingVendor(null)} style={{ display: 'flex', alignItems: 'center', marginBottom: '20px', background: 'none', border: 'none' }}>
                                    <ArrowLeft size={16} style={{ marginRight: '8px' }} /> Back to Search
                                </button>
                                <h2>Edit Vendor Details</h2>
                                <form onSubmit={handleUpdateVendor} style={{ marginTop: '30px' }}>
                                    <div className="grid">
                                        <div style={{ marginBottom: '20px' }}>
                                            <label className="stat-label">Vendor Title</label>
                                            <input
                                                className="glass-card"
                                                style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                                value={editingVendor.VEND_TITL}
                                                onChange={e => setEditingVendor({ ...editingVendor, VEND_TITL: e.target.value })}
                                                required
                                            />
                                        </div>
                                        <div style={{ marginBottom: '20px' }}>
                                            <label className="stat-label">Category</label>
                                            <input
                                                className="glass-card"
                                                style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                                value={editingVendor.VEND_CATEGRY}
                                                onChange={e => setEditingVendor({ ...editingVendor, VEND_CATEGRY: e.target.value })}
                                                required
                                            />
                                        </div>
                                    </div>
                                    <div className="grid">
                                        <div style={{ marginBottom: '20px' }}>
                                            <label className="stat-label">Phone</label>
                                            <input
                                                className="glass-card"
                                                style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                                value={editingVendor.phone || ''}
                                                onChange={e => setEditingVendor({ ...editingVendor, phone: e.target.value })}
                                            />
                                        </div>
                                        <div style={{ marginBottom: '20px' }}>
                                            <label className="stat-label">Email</label>
                                            <input
                                                className="glass-card"
                                                style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                                value={editingVendor.email || ''}
                                                onChange={e => setEditingVendor({ ...editingVendor, email: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                    <div style={{ marginBottom: '20px' }}>
                                        <label className="stat-label">City/Region</label>
                                        <input
                                            className="glass-card"
                                            style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                            value={editingVendor.CITY || ''}
                                            onChange={e => setEditingVendor({ ...editingVendor, CITY: e.target.value })}
                                        />
                                    </div>
                                    <div style={{ marginBottom: '20px' }}>
                                        <label className="stat-label">Industry Type</label>
                                        <input
                                            className="glass-card"
                                            style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                            value={editingVendor.INDUSTRY_TYPE || ''}
                                            onChange={e => setEditingVendor({ ...editingVendor, INDUSTRY_TYPE: e.target.value })}
                                        />
                                    </div>
                                    <div style={{ marginBottom: '30px' }}>
                                        <label className="stat-label">Description</label>
                                        <textarea
                                            className="glass-card"
                                            style={{ width: '100%', height: '120px', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                            value={editingVendor.VEND_DESC || ''}
                                            onChange={e => setEditingVendor({ ...editingVendor, VEND_DESC: e.target.value })}
                                        />
                                    </div>
                                    <button className="btn-primary" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                                        <Save size={18} /> Save Changes to Cloud
                                    </button>
                                </form>
                            </div>
                        ) : (
                            <>
                                <div className="glass-card" style={{ padding: '24px 28px', marginBottom: '30px' }}>
                                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                                        <div style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center' }}>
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
                                                placeholder="Search by Title, Category, City or Email..."
                                                value={vendorSearch}
                                                onChange={e => setVendorSearch(e.target.value)}
                                                onKeyPress={e => e.key === 'Enter' && handleVendorSearch()}
                                            />
                                        </div>
                                        <button
                                            className="btn-primary"
                                            onClick={handleVendorSearch}
                                            disabled={searchingVendor}
                                            style={{
                                                flexShrink: 0,
                                                whiteSpace: 'nowrap',
                                                height: '50px',
                                                padding: '0 24px',
                                                borderRadius: '12px',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '8px',
                                                fontSize: '14px',
                                                fontWeight: '600'
                                            }}
                                        >
                                            <Search size={16} />
                                            {searchingVendor ? 'Searching...' : 'Search'}
                                        </button>
                                        <button
                                            className="btn-primary"
                                            style={{
                                                background: 'var(--secondary)',
                                                flexShrink: 0,
                                                whiteSpace: 'nowrap',
                                                height: '50px',
                                                padding: '0 20px',
                                                borderRadius: '12px',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '8px',
                                                fontSize: '14px',
                                                fontWeight: '600'
                                            }}
                                            onClick={() => {
                                                setVendorForm({ VEND_TITL: '', VEND_CATEGRY: '', VEND_DESC: '', phone: '', email: '', CITY: '', INDUSTRY_TYPE: '' });
                                                setActiveTab('add-vendor');
                                            }}
                                        >
                                            <Plus size={18} /> New
                                        </button>
                                    </div>
                                </div>

                                <div className="grid">
                                    {vendorResults.map(vendor => (
                                        <div key={vendor._id} className="glass-card stat-card" style={{ padding: '24px', cursor: 'pointer' }} onClick={() => setEditingVendor(vendor)}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                                <div className="stat-label">{vendor.VEND_CATEGRY}</div>
                                                <Edit2 size={16} style={{ opacity: 0.5 }} />
                                            </div>
                                            <h3 style={{ margin: '10px 0' }}>{vendor.VEND_TITL}</h3>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '16px', fontSize: '14px', color: 'var(--text-muted)' }}>
                                                {vendor.CITY && <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><MapPin size={14} /> {vendor.CITY}</div>}
                                                {vendor.phone && <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Phone size={14} /> {vendor.phone}</div>}
                                                {vendor.email && <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Mail size={14} /> {vendor.email}</div>}
                                            </div>
                                            {vendor.VEND_DESC && <p style={{ marginTop: '16px', fontSize: '13px', color: 'var(--text-muted)' }}>{vendor.VEND_DESC.substring(0, 80)}...</p>}
                                        </div>
                                    ))}
                                </div>

                                {vendorResults.length === 0 && !searchingVendor && vendorSearch && (
                                    <div style={{ textAlign: 'center', padding: '60px' }}>
                                        <Users size={48} style={{ opacity: 0.2, margin: '0 auto 20px' }} />
                                        <p style={{ color: 'var(--text-muted)' }}>No vendors found matching "{vendorSearch}"</p>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                )
            }

            {
                activeTab === 'add-vendor' && (
                    <div className="glass-card" style={{ maxWidth: '800px', margin: '0 auto', padding: '40px' }}>
                        <button className="nav-link" onClick={() => setActiveTab('search-vendor')} style={{ display: 'flex', alignItems: 'center', marginBottom: '20px', background: 'none', border: 'none' }}>
                            <ArrowLeft size={16} style={{ marginRight: '8px' }} /> Back to Search
                        </button>
                        <h2>Add New Vendor to MongoDB</h2>
                        <form onSubmit={handleAddVendor} style={{ marginTop: '30px' }}>
                            <div className="grid">
                                <div style={{ marginBottom: '20px' }}>
                                    <label className="stat-label">Vendor Title</label>
                                    <input
                                        className="glass-card"
                                        style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                        value={vendorForm.VEND_TITL}
                                        onChange={e => setVendorForm({ ...vendorForm, VEND_TITL: e.target.value })}
                                        required
                                    />
                                </div>
                                <div style={{ marginBottom: '20px' }}>
                                    <label className="stat-label">Category</label>
                                    <input
                                        className="glass-card"
                                        style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                        value={vendorForm.VEND_CATEGRY}
                                        onChange={e => setVendorForm({ ...vendorForm, VEND_CATEGRY: e.target.value })}
                                        required
                                    />
                                </div>
                            </div>
                            <div className="grid">
                                <div style={{ marginBottom: '20px' }}>
                                    <label className="stat-label">Phone</label>
                                    <input
                                        className="glass-card"
                                        style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                        value={vendorForm.phone}
                                        onChange={e => setVendorForm({ ...vendorForm, phone: e.target.value })}
                                    />
                                </div>
                                <div style={{ marginBottom: '20px' }}>
                                    <label className="stat-label">Email</label>
                                    <input
                                        className="glass-card"
                                        style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                        value={vendorForm.email}
                                        onChange={e => setVendorForm({ ...vendorForm, email: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div style={{ marginBottom: '20px' }}>
                                <label className="stat-label">City/Region</label>
                                <input
                                    className="glass-card"
                                    style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                    value={vendorForm.CITY}
                                    onChange={e => setVendorForm({ ...vendorForm, CITY: e.target.value })}
                                />
                            </div>
                            <div style={{ marginBottom: '30px' }}>
                                <label className="stat-label">Description</label>
                                <textarea
                                    className="glass-card"
                                    style={{ width: '100%', height: '120px', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                    value={vendorForm.VEND_DESC}
                                    onChange={e => setVendorForm({ ...vendorForm, VEND_DESC: e.target.value })}
                                />
                            </div>
                            <button className="btn-primary" style={{ width: '100%', background: 'var(--secondary)' }}>Add to Cloud MongoDB</button>
                        </form>
                    </div>
                )
            }
            {
                activeTab === 'manage-experts' && (
                    <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
                        {editingExpert ? (
                            <div className="glass-card" style={{ padding: '40px' }}>
                                <button className="nav-link" onClick={() => setEditingExpert(null)} style={{ display: 'flex', alignItems: 'center', marginBottom: '20px', background: 'none', border: 'none' }}>
                                    <ArrowLeft size={16} style={{ marginRight: '8px' }} /> Back to Experts
                                </button>
                                <h2>Edit Expert Profile</h2>
                                <form onSubmit={handleUpdateExpert} style={{ marginTop: '30px' }}>
                                    <div className="grid">
                                        <div style={{ marginBottom: '20px' }}>
                                            <label className="stat-label">Full Name</label>
                                            <input className="glass-card" style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }} value={editingExpert.name} onChange={e => setEditingExpert({ ...editingExpert, name: e.target.value })} required />
                                        </div>
                                        <div style={{ marginBottom: '20px' }}>
                                            <label className="stat-label">Implementations Count</label>
                                            <input type="number" className="glass-card" style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }} value={editingExpert.implementation_count} onChange={e => setEditingExpert({ ...editingExpert, implementation_count: e.target.value })} required />
                                        </div>
                                    </div>
                                    <div className="grid">
                                        <div style={{ marginBottom: '20px' }}>
                                            <label className="stat-label">Avg. Delivery Time</label>
                                            <input className="glass-card" style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }} value={editingExpert.avg_time} onChange={e => setEditingExpert({ ...editingExpert, avg_time: e.target.value })} placeholder="e.g. 2 weeks" />
                                        </div>
                                        <div style={{ marginBottom: '20px' }}>
                                            <label className="stat-label">Previous Billing/Rate</label>
                                            <input className="glass-card" style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }} value={editingExpert.billing_info} onChange={e => setEditingExpert({ ...editingExpert, billing_info: e.target.value })} placeholder="e.g. $50/hr or $2000 fixed" />
                                        </div>
                                    </div>
                                    <div style={{ marginBottom: '30px' }}>
                                        <label className="stat-label">Portfolio Summary (Apps & Agents Built)</label>
                                        <textarea className="glass-card" style={{ width: '100%', height: '120px', padding: '12px', background: 'var(--bg-dark)', color: 'white' }} value={editingExpert.projects_summary} onChange={e => setEditingExpert({ ...editingExpert, projects_summary: e.target.value })} placeholder="List the apps and agents this expert has built or implemented..." />
                                    </div>
                                    <button className="btn-primary" style={{ width: '100%' }}><Save size={18} /> Update Expert Profile</button>
                                </form>
                            </div>
                        ) : activeTab === 'add-expert' ? (
                            <div className="glass-card" style={{ padding: '40px' }}>
                                <button className="nav-link" onClick={() => setActiveTab('manage-experts')} style={{ display: 'flex', alignItems: 'center', marginBottom: '20px', background: 'none', border: 'none' }}>
                                    <ArrowLeft size={16} style={{ marginRight: '8px' }} /> Back
                                </button>
                                <h2>Add New Expert</h2>
                                <form onSubmit={handleAddExpert} style={{ marginTop: '30px' }}>
                                    <div className="grid">
                                        <div style={{ marginBottom: '20px' }}>
                                            <label className="stat-label">Full Name</label>
                                            <input className="glass-card" style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }} value={expertForm.name} onChange={e => setExpertForm({ ...expertForm, name: e.target.value })} required />
                                        </div>
                                        <div style={{ marginBottom: '20px' }}>
                                            <label className="stat-label">Implementations Count</label>
                                            <input type="number" className="glass-card" style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }} value={expertForm.implementation_count} onChange={e => setExpertForm({ ...expertForm, implementation_count: e.target.value })} required />
                                        </div>
                                    </div>
                                    <div className="grid">
                                        <div style={{ marginBottom: '20px' }}>
                                            <label className="stat-label">Avg. Delivery Time</label>
                                            <input className="glass-card" style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }} value={expertForm.avg_time} onChange={e => setExpertForm({ ...expertForm, avg_time: e.target.value })} />
                                        </div>
                                        <div style={{ marginBottom: '20px' }}>
                                            <label className="stat-label">Billing Rate</label>
                                            <input className="glass-card" style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }} value={expertForm.billing_info} onChange={e => setExpertForm({ ...expertForm, billing_info: e.target.value })} />
                                        </div>
                                    </div>
                                    <div style={{ marginBottom: '30px' }}>
                                        <label className="stat-label">Portfolio Summary</label>
                                        <textarea className="glass-card" style={{ width: '100%', height: '120px', padding: '12px', background: 'var(--bg-dark)', color: 'white' }} value={expertForm.projects_summary} onChange={e => setExpertForm({ ...expertForm, projects_summary: e.target.value })} />
                                    </div>
                                    <button className="btn-primary" style={{ width: '100%' }}>Add Expert</button>
                                </form>
                            </div>
                        ) : (
                            <>
                                <div className="glass-card" style={{ padding: '30px', marginBottom: '30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <h2>Registered Experts</h2>
                                    <button className="btn-primary" onClick={() => setActiveTab('add-expert')}><Plus size={18} /> New Expert</button>
                                </div>
                                <div className="grid">
                                    {experts.map(exp => (
                                        <div key={exp._id} className="glass-card stat-card" style={{ padding: '24px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <h3 onClick={() => setEditingExpert(exp)} style={{ cursor: 'pointer' }}>{exp.name}</h3>
                                                <div style={{ display: 'flex', gap: '10px' }}>
                                                    {exp.onboarding_status === 'VERIFICATION_PENDING' && (
                                                        <button
                                                            className="btn-primary"
                                                            style={{ padding: '4px 12px', fontSize: '10px', background: '#10b981' }}
                                                            onClick={async () => {
                                                                const token = localStorage.getItem('token')
                                                                await fetch(`${API_BASE_URL}/api/admin/experts/${exp._id}/verify`, {
                                                                    method: 'POST',
                                                                    headers: { 'Authorization': `Bearer ${token}` }
                                                                })
                                                                fetchExperts()
                                                            }}
                                                        >
                                                            Verify
                                                        </button>
                                                    )}
                                                    <Edit2 size={16} style={{ opacity: 0.5, cursor: 'pointer' }} onClick={() => setEditingExpert(exp)} />
                                                </div>
                                            </div>
                                            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginTop: '10px' }}>
                                                <div style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 'bold' }}>{exp.experience_years || 0} Yrs Exp</div>
                                                <div style={{ padding: '2px 8px', borderRadius: '4px', background: 'rgba(255,255,255,0.05)', fontSize: '10px', color: 'var(--text-muted)' }}>
                                                    {exp.onboarding_status || 'ONBOARDED'}
                                                </div>
                                            </div>

                                            {exp.onboarding_progress && exp.onboarding_status !== 'ONBOARDED' && (
                                                <div style={{ marginTop: '20px', padding: '15px', background: 'rgba(255,255,255,0.02)', borderRadius: '10px' }}>
                                                    <div style={{ fontSize: '12px', fontWeight: 'bold', marginBottom: '10px', opacity: 0.7 }}>ONBOARDING STEPS</div>

                                                    {/* Online Test Approval */}
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', fontSize: '13px' }}>
                                                        <span>Online Test: {exp.onboarding_progress.online_test?.status}</span>
                                                        {exp.onboarding_progress.online_test?.status === 'SUBMITTED' && (
                                                            <div style={{ display: 'flex', gap: '5px' }}>
                                                                <button className="btn-primary" style={{ padding: '2px 8px', fontSize: '10px' }} onClick={() => handleApproveStep(exp._id, 'online_test', true)}>Approve</button>
                                                                <button className="btn-primary" style={{ padding: '2px 8px', fontSize: '10px', background: '#ef4444' }} onClick={() => handleApproveStep(exp._id, 'online_test', false)}>Reject</button>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Machine Test Approval */}
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', fontSize: '13px' }}>
                                                        <span>Machine Test: {exp.onboarding_progress.machine_test?.status}</span>
                                                        {exp.onboarding_progress.machine_test?.status === 'SUBMITTED' && (
                                                            <div style={{ display: 'flex', gap: '5px' }}>
                                                                <button className="btn-primary" style={{ padding: '2px 8px', fontSize: '10px' }} onClick={() => handleApproveStep(exp._id, 'machine_test', true)}>Approve</button>
                                                                <button className="btn-primary" style={{ padding: '2px 8px', fontSize: '10px', background: '#ef4444' }} onClick={() => handleApproveStep(exp._id, 'machine_test', false)}>Reject</button>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Dummy Projects Approval */}
                                                    {exp.onboarding_progress.dummy_projects?.map((proj, idx) => (
                                                        <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px', fontSize: '12px', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '8px' }}>
                                                            <span>Proj: {proj.name} ({proj.status})</span>
                                                            {proj.status === 'SUBMITTED' && (
                                                                <div style={{ display: 'flex', gap: '5px' }}>
                                                                    <button className="btn-primary" style={{ padding: '2px 6px', fontSize: '9px' }} onClick={() => handleApproveStep(exp._id, 'dummy_projects', true, idx)}>Approve</button>
                                                                    <button className="btn-primary" style={{ padding: '2px 6px', fontSize: '9px', background: '#ef4444' }} onClick={() => handleApproveStep(exp._id, 'dummy_projects', false, idx)}>Reject</button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            <div style={{ marginTop: '10px', fontSize: '14px', color: 'var(--text-main)' }}>{exp.implementation_count} Projects Done</div>
                                            <p style={{ marginTop: '10px', fontSize: '13px', color: 'var(--text-muted)' }}>{exp.projects_summary?.substring(0, 100)}...</p>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )
                        }
                    </div>
                )
            }
            {
                activeTab === 'manage-contracts' && (
                    <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
                        {editingContract ? (
                            <div className="glass-card" style={{ padding: '40px' }}>
                                <button className="nav-link" onClick={() => setEditingContract(null)} style={{ display: 'flex', alignItems: 'center', marginBottom: '20px', background: 'none', border: 'none' }}>
                                    <ArrowLeft size={16} style={{ marginRight: '8px' }} /> Back to Project List
                                </button>
                                <h2>Manage Project Implementation</h2>
                                <form onSubmit={handleUpdateContract} style={{ marginTop: '30px' }}>
                                    <div className="grid">
                                        <div style={{ marginBottom: '20px' }}>
                                            <label className="stat-label">User</label>
                                            <div className="glass-card" style={{ padding: '12px', background: 'var(--bg-dark)', opacity: 0.6 }}>{editingContract.userEmail}</div>
                                        </div>
                                        <div style={{ marginBottom: '20px' }}>
                                            <label className="stat-label">Assign/Change Expert</label>
                                            <select
                                                className="glass-card"
                                                style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                                value={editingContract.expertId || ''}
                                                onChange={e => {
                                                    const exp = experts.find(ex => ex._id === e.target.value);
                                                    setEditingContract({ ...editingContract, expertId: e.target.value, expertName: exp ? exp.name : '' });
                                                }}
                                            >
                                                <option value="">-- No Expert Assigned --</option>
                                                {experts.map(exp => <option key={exp._id} value={exp._id}>{exp.name}</option>)}
                                            </select>
                                        </div>
                                    </div>
                                    <div className="grid">
                                        <div style={{ marginBottom: '20px' }}>
                                            <label className="stat-label">Target Solution</label>
                                            <div className="glass-card" style={{ padding: '12px', background: 'var(--bg-dark)', opacity: 0.6 }}>{editingContract.targetName} ({editingContract.targetType})</div>
                                        </div>
                                        <div style={{ marginBottom: '20px' }}>
                                            <label className="stat-label">Status</label>
                                            <select
                                                className="glass-card"
                                                style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                                value={editingContract.status}
                                                onChange={e => setEditingContract({ ...editingContract, status: e.target.value })}
                                            >
                                                <option value="PENDING">PENDING</option>
                                                <option value="ASSIGNED">ASSIGNED</option>
                                                <option value="IN_PROGRESS">IN_PROGRESS</option>
                                                <option value="COMPLETED">COMPLETED</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div className="grid" style={{ gridTemplateColumns: '1fr 1fr 1fr', gap: '20px', marginBottom: '30px' }}>
                                        <div>
                                            <label className="stat-label">AI Estimate (Hrs)</label>
                                            <input type="number" className="glass-card" style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }} value={editingContract.ai_estimate_hours || ''} onChange={e => setEditingContract({ ...editingContract, ai_estimate_hours: e.target.value })} placeholder="e.g. 40" />
                                        </div>
                                        <div>
                                            <label className="stat-label">Expert Est. (Hrs)</label>
                                            <input type="number" className="glass-card" style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }} value={editingContract.expert_initial_estimate_hours || ''} onChange={e => setEditingContract({ ...editingContract, expert_initial_estimate_hours: e.target.value })} placeholder="e.g. 45" />
                                        </div>
                                        <div>
                                            <label className="stat-label">PM Estimate (Hrs)</label>
                                            <input type="number" className="glass-card" style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }} value={editingContract.pm_estimate_hours || ''} onChange={e => setEditingContract({ ...editingContract, pm_estimate_hours: e.target.value })} placeholder="e.g. 35" />
                                        </div>
                                    </div>

                                    <div style={{ borderTop: '1px solid var(--glass-border)', marginTop: '20px', paddingTop: '30px', marginBottom: '30px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                                            <div className="stat-label" style={{ color: 'var(--primary)', fontWeight: 'bold', letterSpacing: '1px' }}>PROJECT ARTIFACTS (BR, TR, USE CASES)</div>
                                            <label className="nav-link" style={{ cursor: 'pointer', fontSize: '11px' }}>
                                                <Plus size={14} /> Upload New
                                                <input type="file" style={{ display: 'none' }} onChange={async (e) => {
                                                    const file = e.target.files[0];
                                                    if (!file) return;
                                                    const type = prompt('Document Type (e.g. BR, TR, Use Case, User Stories):', 'BR');
                                                    if (type === null) return; // Prompt cancelled

                                                    const formData = new FormData();
                                                    formData.append('file', file);
                                                    formData.append('docType', type);
                                                    const token = localStorage.getItem('token');
                                                    const res = await fetch(`${API_BASE_URL}/api/contracts/${editingContract._id}/documents`, {
                                                        method: 'POST',
                                                        headers: { 'Authorization': `Bearer ${token}` },
                                                        body: formData
                                                    });
                                                    if (res.ok) {
                                                        alert('Document uploaded successfully!');
                                                        const updatedRes = await fetch(`${API_BASE_URL}/api/admin/contracts`, {
                                                            headers: { 'Authorization': `Bearer ${token}` }
                                                        });
                                                        const updatedData = await updatedRes.json();
                                                        setContracts(updatedData);
                                                        const updatedContract = updatedData.find(c => String(c._id) === String(editingContract._id));
                                                        if (updatedContract) setEditingContract(updatedContract);
                                                    } else {
                                                        const errData = await res.json();
                                                        alert(`Upload failed: ${errData.error || 'Server error'}`);
                                                    }
                                                }} />
                                            </label>
                                        </div>
                                        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '20px' }}>
                                            {editingContract.documents?.map((doc, idx) => (
                                                <a key={idx} href={`${API_BASE_URL}${doc.path}`} target="_blank" rel="noreferrer"
                                                    style={{
                                                        display: 'flex',
                                                        flexDirection: 'column',
                                                        alignItems: 'center',
                                                        textAlign: 'center',
                                                        gap: '12px',
                                                        padding: '24px',
                                                        background: 'rgba(255,255,255,0.03)',
                                                        borderRadius: '12px',
                                                        textDecoration: 'none',
                                                        color: 'inherit',
                                                        border: '1px solid var(--glass-border)',
                                                        transition: 'transform 0.2s'
                                                    }}
                                                    onMouseOver={e => e.currentTarget.style.transform = 'translateY(-5px)'}
                                                    onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}
                                                >
                                                    <div style={{ padding: '15px', background: 'rgba(99, 102, 241, 0.1)', borderRadius: '50%' }}>
                                                        <FileText size={32} color="var(--primary)" />
                                                    </div>
                                                    <div style={{ width: '100%', overflow: 'hidden' }}>
                                                        <div style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--primary)', marginBottom: '4px' }}>{doc.type}</div>
                                                        <div style={{ fontSize: '13px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: '500' }}>{doc.name}</div>
                                                        <div style={{ fontSize: '10px', opacity: 0.4, marginTop: '8px' }}>{new Date(doc.uploadedAt).toLocaleDateString()}</div>
                                                    </div>
                                                </a>
                                            ))}
                                            {(!editingContract.documents || editingContract.documents.length === 0) && (
                                                <div style={{ gridColumn: '1/-1', padding: '20px', textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: '10px', fontSize: '13px', opacity: 0.5 }}>
                                                    No documents uploaded yet.
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <button className="btn-primary" style={{ width: '100%' }}>Update Contract Status</button>
                                </form>
                            </div>
                        ) : (
                            <div>
                                <div className="glass-card" style={{ padding: '30px', marginBottom: '30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                        <h2>Project List</h2>
                                        <p style={{ color: 'var(--text-muted)' }}>Monitor and assign experts to user requests.</p>
                                    </div>
                                    <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                                        <button className="btn-primary" onClick={() => setActiveTab('add-contract')} style={{ padding: '8px 16px', fontSize: '12px' }}>
                                            <Plus size={16} style={{ marginRight: '6px' }} /> Create New Project
                                        </button>
                                        <div style={{ display: 'flex', gap: '8px', borderLeft: '1px solid var(--glass-border)', paddingLeft: '15px' }}>
                                            {['ALL', 'PENDING', 'IN_PROGRESS', 'COMPLETED'].map(status => (
                                                <button
                                                    key={status}
                                                    onClick={() => setContractFilter(status)}
                                                    style={{
                                                        padding: '8px 16px',
                                                        borderRadius: '8px',
                                                        fontSize: '11px',
                                                        fontWeight: 'bold',
                                                        border: 'none',
                                                        cursor: 'pointer',
                                                        background: contractFilter === status ? 'var(--primary)' : 'var(--bg-dark)',
                                                        color: 'white'
                                                    }}
                                                >
                                                    {status}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                    {contracts.filter(c => contractFilter === 'ALL' || c.status === contractFilter).map(contract => (
                                        <div key={contract._id} className="glass-card" style={{ padding: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <div style={{ flex: 1 }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                                                    <div className="stat-label" style={{ fontSize: '10px' }}>{contract.targetType} IMPLEMENTATION</div>
                                                    <div style={{ padding: '4px 8px', borderRadius: '4px', background: contract.status === 'COMPLETED' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)', color: contract.status === 'COMPLETED' ? '#10b981' : '#f59e0b', fontSize: '10px', fontWeight: 'bold' }}>
                                                        {contract.status}
                                                    </div>
                                                </div>
                                                <h3 style={{ margin: 0 }}>{contract.targetName}</h3>
                                                <p style={{ margin: '8px 0', fontSize: '14px', color: 'var(--text-muted)' }}>
                                                    User: <strong>{contract.userEmail}</strong> | Expert: <strong>{contract.expertName || 'Not Assigned'}</strong>
                                                </p>
                                                {contract.documents?.length > 0 && (
                                                    <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                                                        {contract.documents.slice(0, 3).map((doc, idx) => (
                                                            <div key={idx} style={{ padding: '4px 8px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '10px', color: 'var(--primary)' }}>
                                                                <FileText size={12} /> {doc.type}
                                                            </div>
                                                        ))}
                                                        {contract.documents.length > 3 && <div style={{ fontSize: '10px', opacity: 0.5 }}>+{contract.documents.length - 3} more</div>}
                                                    </div>
                                                )}
                                            </div>
                                            <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                                                <div style={{ textAlign: 'right', minWidth: '80px', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'center' }}>
                                                    <div style={{ fontSize: '10px', opacity: 0.5 }}>FILES</div>
                                                    <div style={{ fontWeight: 'bold', fontSize: '18px' }}>{contract.documents?.length || 0}</div>
                                                </div>
                                                <button className="btn-primary" onClick={() => setEditingContract(contract)}>Manage</button>
                                            </div>
                                        </div>
                                    ))}
                                    {contracts.length === 0 && <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No contracts found.</p>}
                                </div>
                            </div>
                        )
                        }
                    </div>
                )
            }

            {
                activeTab === 'add-contract' && (
                    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                        <div className="glass-card" style={{ padding: '40px' }}>
                            <button className="nav-link" onClick={() => setActiveTab('manage-contracts')} style={{ display: 'flex', alignItems: 'center', marginBottom: '20px', background: 'none', border: 'none' }}>
                                < ArrowLeft size={16} style={{ marginRight: '8px' }} /> Back to Projects
                            </button>
                            <h2>Create New Project</h2>
                            <form onSubmit={handleCreateContract} style={{ marginTop: '30px' }}>
                                <div className="grid">
                                    <div style={{ marginBottom: '20px' }}>
                                        <label className="stat-label">User Email</label>
                                        <input className="glass-card" style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }} value={contractForm.userEmail} onChange={e => setContractForm({ ...contractForm, userEmail: e.target.value })} placeholder="Customer email..." required />
                                    </div>
                                    <div style={{ marginBottom: '20px' }}>
                                        <label className="stat-label">Assign Expert</label>
                                        <select className="glass-card" style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }} value={contractForm.expertId} onChange={e => {
                                            const exp = experts.find(ex => ex._id === e.target.value);
                                            setContractForm({ ...contractForm, expertId: e.target.value, expertName: exp ? exp.name : '' });
                                        }}>
                                            <option value="">-- No Expert Assigned --</option>
                                            {experts.map(exp => <option key={exp._id} value={exp._id}>{exp.name}</option>)}
                                        </select>
                                    </div>
                                </div>
                                <div className="grid">
                                    <div style={{ marginBottom: '20px' }}>
                                        <label className="stat-label">Solution Type</label>
                                        <select className="glass-card" style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }} value={contractForm.targetType} onChange={e => setContractForm({ ...contractForm, targetType: e.target.value })}>
                                            <option value="AGENT">AI Agent</option>
                                            <option value="APP">Software App</option>
                                        </select>
                                    </div>
                                    <div style={{ marginBottom: '20px' }}>
                                        <label className="stat-label">Solution Name</label>
                                        <input className="glass-card" style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }} value={contractForm.targetName} onChange={e => setContractForm({ ...contractForm, targetName: e.target.value })} placeholder="Target Agent/App name..." required />
                                    </div>
                                </div>
                                <div className="grid" style={{ gridTemplateColumns: '1fr 1fr 1fr', gap: '20px', marginBottom: '30px' }}>
                                    <div>
                                        <label className="stat-label">AI Estimate (Hrs)</label>
                                        <input type="number" className="glass-card" style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }} value={contractForm.ai_estimate_hours} onChange={e => setContractForm({ ...contractForm, ai_estimate_hours: e.target.value })} placeholder="e.g. 40" />
                                    </div>
                                    <div>
                                        <label className="stat-label">Expert Est. (Hrs)</label>
                                        <input type="number" className="glass-card" style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }} value={contractForm.expert_initial_estimate_hours} onChange={e => setContractForm({ ...contractForm, expert_initial_estimate_hours: e.target.value })} placeholder="e.g. 45" />
                                    </div>
                                    <div>
                                        <label className="stat-label">PM Estimate (Hrs)</label>
                                        <input type="number" className="glass-card" style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }} value={contractForm.pm_estimate_hours} onChange={e => setContractForm({ ...contractForm, pm_estimate_hours: e.target.value })} placeholder="e.g. 35" />
                                    </div>
                                </div>
                                <div style={{ marginBottom: '30px' }}>
                                    <label className="stat-label">Fixed Price/Billing Rate</label>
                                    <input className="glass-card" style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }} value={contractForm.price} onChange={e => setContractForm({ ...contractForm, price: e.target.value })} placeholder="e.g. $1500" />
                                </div>

                                <div style={{ marginBottom: '30px', padding: '24px', border: '1px dashed var(--glass-border)', borderRadius: '12px', background: 'rgba(99, 102, 241, 0.05)' }}>
                                    <div className="stat-label" style={{ color: 'var(--primary)', fontWeight: 'bold', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <FileText size={16} /> INITIAL PROJECT ARTIFACT (OPTIONAL)
                                    </div>
                                    <div className="grid" style={{ gridTemplateColumns: '1fr 2fr', gap: '15px' }}>
                                        <div>
                                            <label className="stat-label" style={{ fontSize: '10px' }}>DOC TYPE</label>
                                            <select className="glass-card" style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white' }} value={createDocType} onChange={e => setCreateDocType(e.target.value)}>
                                                <option value="BR">BR (Business Req)</option>
                                                <option value="TR">TR (Technical Req)</option>
                                                <option value="USE_CASE">Use Case</option>
                                                <option value="USER_STORIES">User Stories</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="stat-label" style={{ fontSize: '10px' }}>UPLOAD FILE</label>
                                            <input
                                                type="file"
                                                className="glass-card"
                                                style={{ width: '100%', padding: '10px', background: 'var(--bg-dark)', color: 'white' }}
                                                onChange={e => setCreateFile(e.target.files[0])}
                                            />
                                            {createFile && (
                                                <div style={{ fontSize: '11px', color: 'var(--primary)', marginTop: '5px' }}>
                                                    Selected: {createFile.name}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <button className="btn-primary" style={{ width: '100%', padding: '16px' }}>Create & Initialize Project</button>
                            </form>
                        </div>
                    </div>
                )
            }

            {
                activeTab === 'track-hours' && (
                    <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
                        <div className="glass-card" style={{ padding: '30px', marginBottom: '30px' }}>
                            <h2>Track Expert Performance</h2>
                            <p style={{ color: 'var(--text-muted)' }}>Compare managerial estimations with actual expert output, log discrepancies, and rate performance.</p>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
                            {contracts.map(contract => {
                                const totalEstimated = (contract.estimates || []).reduce((acc, est) => acc + (parseFloat(est.hours) || 0), 0);
                                const actualHours = contract.completedHours || 0;
                                const variance = actualHours - totalEstimated;
                                const isOver = variance > 0;

                                return (
                                    <div key={contract._id} className="glass-card" style={{ padding: '30px', borderLeft: isOver ? '4px solid #ef4444' : '4px solid #10b981' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '25px', borderBottom: '1px solid var(--glass-border)', paddingBottom: '15px' }}>
                                            <div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                                                    <div className="stat-label" style={{ fontSize: '10px' }}>{contract.targetType} IMPLEMENTATION</div>
                                                    <div style={{ padding: '4px 8px', borderRadius: '4px', background: 'rgba(99, 102, 241, 0.1)', color: 'var(--primary)', fontSize: '10px', fontWeight: 'bold' }}>
                                                        {contract.status}
                                                    </div>
                                                </div>
                                                <h3 style={{ margin: 0, fontSize: '20px' }}>{contract.targetName}</h3>
                                                <p style={{ margin: '4px 0', fontSize: '14px', color: 'var(--text-muted)' }}>
                                                    Expert: <strong style={{ color: 'var(--text-main)' }}>{contract.expertName || 'Not Assigned'}</strong> | User: {contract.userEmail}
                                                </p>
                                            </div>
                                            <div style={{ textAlign: 'right' }}>
                                                <div className="stat-label" style={{ fontSize: '11px' }}>CONTRACT VALUE</div>
                                                <div style={{ fontWeight: 'bold', color: 'var(--primary)', fontSize: '22px' }}>{contract.price || '$0'}</div>
                                            </div>
                                        </div>

                                        <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '40px' }}>
                                            {/* Left: Estimations & Documents */}
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
                                                {/* Estimation Comparison */}
                                                <div>
                                                    <div className="stat-label" style={{ marginBottom: '15px' }}>INITIAL VS BIDDING ESTIMATES</div>
                                                    <div className="grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '20px' }}>
                                                        <div style={{ padding: '12px', background: 'rgba(99, 102, 241, 0.05)', borderRadius: '8px', textAlign: 'center' }}>
                                                            <div style={{ fontSize: '10px', opacity: 0.6 }}>AI ESTIMATE</div>
                                                            <div style={{ fontWeight: 'bold' }}>{contract.ai_estimate_hours || 0}h</div>
                                                        </div>
                                                        <div style={{ padding: '12px', background: 'rgba(99, 102, 241, 0.05)', borderRadius: '8px', textAlign: 'center' }}>
                                                            <div style={{ fontSize: '10px', opacity: 0.6 }}>EXPERT EST</div>
                                                            <div style={{ fontWeight: 'bold' }}>{contract.expert_initial_estimate_hours || 0}h</div>
                                                        </div>
                                                        <div style={{ padding: '12px', background: 'rgba(99, 102, 241, 0.05)', borderRadius: '8px', textAlign: 'center' }}>
                                                            <div style={{ fontSize: '10px', opacity: 0.6 }}>PM ESTIMATE</div>
                                                            <div style={{ fontWeight: 'bold' }}>{contract.pm_estimate_hours || 0}h</div>
                                                        </div>
                                                    </div>

                                                    {/* Expert Bids */}
                                                    <div className="stat-label" style={{ fontSize: '11px', marginBottom: '10px' }}>EXPERT BIDDING (HOURS)</div>
                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '120px', overflowY: 'auto', marginBottom: '20px' }}>
                                                        {contract.bidding_estimates?.map((bid, i) => (
                                                            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px', background: 'rgba(255,255,255,0.02)', borderRadius: '6px', fontSize: '12px' }}>
                                                                <span>{bid.expertName}</span>
                                                                <span style={{ color: 'var(--primary)', fontWeight: 'bold' }}>{bid.hours} hrs</span>
                                                            </div>
                                                        ))}
                                                        {(!contract.bidding_estimates || contract.bidding_estimates.length === 0) && <p style={{ fontSize: '11px', opacity: 0.4 }}>No bids yet.</p>}
                                                    </div>
                                                </div>

                                                {/* Project Documents */}
                                                <div>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                                                        <div className="stat-label" style={{ color: 'var(--primary)' }}>PROJECT ARTIFACTS (BR/TR/USE CASE)</div>
                                                        <label className="nav-link" style={{ cursor: 'pointer', fontSize: '11px' }}>
                                                            <Plus size={14} /> Upload
                                                            <input type="file" style={{ display: 'none' }} onChange={async (e) => {
                                                                const file = e.target.files[0];
                                                                if (!file) return;
                                                                const formData = new FormData();
                                                                formData.append('file', file);
                                                                const type = prompt('Document Type (e.g. BR, TR, Use Case):', 'BR');
                                                                if (type === null) return;
                                                                formData.append('docType', type);
                                                                const token = localStorage.getItem('token');
                                                                const res = await fetch(`${API_BASE_URL}/api/contracts/${contract._id}/documents`, {
                                                                    method: 'POST',
                                                                    headers: { 'Authorization': `Bearer ${token}` },
                                                                    body: formData
                                                                });
                                                                if (res.ok) fetchContracts();
                                                            }} />
                                                        </label>
                                                    </div>
                                                    <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                                        {contract.documents?.map((doc, idx) => (
                                                            <a key={idx} href={`${API_BASE_URL}${doc.path}`} target="_blank" rel="noreferrer"
                                                                style={{
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    gap: '12px',
                                                                    padding: '12px',
                                                                    background: 'rgba(255,255,255,0.02)',
                                                                    borderRadius: '8px',
                                                                    textDecoration: 'none',
                                                                    color: 'inherit',
                                                                    border: '1px solid var(--glass-border)'
                                                                }}>
                                                                <div style={{ padding: '8px', background: 'rgba(99, 102, 241, 0.1)', borderRadius: '6px' }}>
                                                                    <FileText size={18} color="var(--primary)" />
                                                                </div>
                                                                <div style={{ overflow: 'hidden' }}>
                                                                    <div style={{ fontSize: '10px', fontWeight: 'bold', color: 'var(--primary)' }}>{doc.type}</div>
                                                                    <div style={{ fontSize: '12px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{doc.name}</div>
                                                                </div>
                                                            </a>
                                                        ))}
                                                        {(!contract.documents || contract.documents.length === 0) && <p style={{ fontSize: '11px', opacity: 0.4, gridColumn: '1/-1' }}>No documents uploaded.</p>}
                                                    </div>
                                                </div>

                                                {/* Phases */}
                                                <div style={{ marginTop: '10px' }}>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                                                        <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Clock size={14} /> Roadmap Phases</div>
                                                        <button
                                                            onClick={async () => {
                                                                const label = prompt("Estimate Label (e.g. Design Phase, Backend):");
                                                                const hours = prompt("Hours:");
                                                                if (label && hours) {
                                                                    const newEstimates = [...(contract.estimates || []), { label, hours: parseFloat(hours), date: new Date() }];
                                                                    const token = localStorage.getItem('token');
                                                                    await fetch(`${API_BASE_URL}/api/admin/contracts/${contract._id}`, {
                                                                        method: 'PUT',
                                                                        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                                                                        body: JSON.stringify({ estimates: newEstimates })
                                                                    });
                                                                    fetchContracts();
                                                                }
                                                            }}
                                                            className="nav-link"
                                                            style={{ padding: '4px 10px', fontSize: '11px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px' }}
                                                        >
                                                            <Plus size={12} /> Add
                                                        </button>
                                                    </div>
                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '120px', overflowY: 'auto', paddingRight: '10px' }}>
                                                        {(contract.estimates || []).map((est, idx) => (
                                                            <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px', background: 'var(--bg-dark)', borderRadius: '6px', fontSize: '13px' }}>
                                                                <span>{est.label}</span>
                                                                <span style={{ fontWeight: 'bold' }}>{est.hours} hrs</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                    <div style={{ marginTop: '15px', padding: '12px', background: 'rgba(99, 102, 241, 0.05)', borderRadius: '8px', display: 'flex', justifyContent: 'space-between' }}>
                                                        <span className="stat-label" style={{ margin: 0 }}>Total Est. Effort</span>
                                                        <span style={{ fontWeight: 'bold', color: 'var(--primary)' }}>{totalEstimated} HRS</span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Right: Actuals & Performance */}
                                            <div>
                                                <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '15px' }}><BarChart3 size={14} /> Performance Analytics</div>

                                                <div style={{ display: 'flex', gap: '20px', marginBottom: '20px' }}>
                                                    <div style={{ flex: 1 }}>
                                                        <label className="stat-label" style={{ fontSize: '11px' }}>ACTUAL HOURS</label>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                            <input
                                                                type="number"
                                                                className="glass-card"
                                                                style={{ width: '100%', padding: '10px', background: 'var(--bg-dark)', color: 'white', textAlign: 'center' }}
                                                                defaultValue={contract.completedHours || 0}
                                                                onBlur={async (e) => {
                                                                    const hours = parseFloat(e.target.value);
                                                                    if (isNaN(hours)) return;
                                                                    const token = localStorage.getItem('token');
                                                                    await fetch(`${API_BASE_URL}/api/admin/contracts/${contract._id}`, {
                                                                        method: 'PUT',
                                                                        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                                                                        body: JSON.stringify({ completedHours: hours })
                                                                    });
                                                                    fetchContracts();
                                                                }}
                                                            />
                                                        </div>
                                                    </div>
                                                    <div style={{ flex: 1, textAlign: 'center' }}>
                                                        <label className="stat-label" style={{ fontSize: '11px' }}>VARIANCE</label>
                                                        <div style={{ fontSize: '24px', fontWeight: 'bold', color: isOver ? '#ef4444' : '#10b981', paddingTop: '5px' }}>
                                                            {isOver ? '+' : ''}{variance} <span style={{ fontSize: '12px', opacity: 0.6 }}>HRS</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div style={{ marginBottom: '15px' }}>
                                                    <label className="stat-label" style={{ fontSize: '11px' }}>REASON FOR DISCREPANCY/DELAY</label>
                                                    <textarea
                                                        className="glass-card"
                                                        style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white', fontSize: '13px', resize: 'none', height: '60px' }}
                                                        placeholder="Reason for variance..."
                                                        defaultValue={contract.discrepancy_reason || ''}
                                                        onBlur={async (e) => {
                                                            const val = e.target.value;
                                                            const token = localStorage.getItem('token');
                                                            await fetch(`${API_BASE_URL}/api/admin/contracts/${contract._id}`, {
                                                                method: 'PUT',
                                                                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                                                                body: JSON.stringify({ discrepancy_reason: val })
                                                            });
                                                        }}
                                                    />
                                                </div>

                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <label className="stat-label" style={{ margin: 0, fontSize: '11px' }}>EXPERT QUALITY RATING</label>
                                                    <div style={{ display: 'flex', gap: '5px' }}>
                                                        {[1, 2, 3, 4, 5].map(star => (
                                                            <Star
                                                                key={star}
                                                                size={18}
                                                                fill={star <= (contract.rating || 0) ? "var(--primary)" : "none"}
                                                                color={star <= (contract.rating || 0) ? "var(--primary)" : "rgba(255,255,255,0.2)"}
                                                                style={{ cursor: 'pointer' }}
                                                                onClick={async () => {
                                                                    const token = localStorage.getItem('token');
                                                                    await fetch(`${API_BASE_URL}/api/admin/contracts/${contract._id}`, {
                                                                        method: 'PUT',
                                                                        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                                                                        body: JSON.stringify({ rating: star })
                                                                    });
                                                                    fetchContracts();
                                                                }}
                                                            />
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                            {contracts.length === 0 && <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px' }}>No active contracts to track.</p>}
                        </div>
                    </div>
                )
            }
            {
                activeTab === 'manage-job-roles' && (
                    <div className="glass-card" style={{ padding: '30px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                            <div>
                                <h2 style={{ margin: 0 }}>Job Role <span className="gradient-text">Management</span></h2>
                                <p style={{ margin: '5px 0 0', opacity: 0.7 }}>Manage standard manual roles and their AI automation potential.</p>
                            </div>
                            {selectedJobCategory && (
                                <button className="btn-primary" onClick={() => {
                                    setEditingRole(null);
                                    setRoleForm({ role_name: '', department: 'Operations', manual_hours_per_week: 40, average_monthly_salary_inr: 30000, manual_tasks: '' });
                                    setShowRoleModal(true);
                                }}>
                                    <Plus size={18} /> Add New Role
                                </button>
                            )}
                        </div>

                        <div style={{ marginBottom: '30px', maxWidth: '400px' }}>
                            <label className="stat-label">Select Category</label>
                            <select
                                className="glass-card"
                                style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white', marginTop: '10px' }}
                                value={selectedJobCategory?.ID || ''}
                                onChange={(e) => {
                                    const cat = categories.find(c => c.ID.toString() === e.target.value);
                                    setSelectedJobCategory(cat);
                                    if (cat) fetchJobRoles(cat.ID);
                                }}
                            >
                                <option value="">-- Choose Category --</option>
                                {categories.map(cat => (
                                    <option key={cat.ID} value={cat.ID}>{cat.MAIN_CATEGORY} - {cat.SUB_CATEGORY}</option>
                                ))}
                            </select>
                        </div>

                        {selectedJobCategory ? (
                            <div className="grid">
                                {jobRoles.length > 0 ? jobRoles.map(role => (
                                    <div key={role.job_role_id} className="glass-card" style={{ padding: '20px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                            <div>
                                                <h3 style={{ margin: 0 }}>{role.role_name}</h3>
                                                <p style={{ margin: '5px 0', fontSize: '12px', opacity: 0.7 }}>
                                                    {role.manual_hours_per_week}h/week | ₹{role.average_monthly_salary_inr.toLocaleString()} salary
                                                </p>
                                            </div>
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                <button
                                                    onClick={() => {
                                                        setEditingRole(role);
                                                        setRoleForm({
                                                            role_name: role.role_name,
                                                            department: role.department || 'Operations',
                                                            manual_hours_per_week: role.manual_hours_per_week,
                                                            average_monthly_salary_inr: role.average_monthly_salary_inr,
                                                            manual_tasks: Array.isArray(role.manual_tasks) ? role.manual_tasks.join(', ') : role.manual_tasks
                                                        });
                                                        setShowRoleModal(true);
                                                    }}
                                                    style={{ background: 'rgba(59, 130, 246, 0.1)', border: 'none', color: '#3b82f6', padding: '6px', borderRadius: '4px', cursor: 'pointer' }}
                                                >
                                                    <Edit2 size={16} />
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteRole(role.job_role_id)}
                                                    style={{ background: 'rgba(239, 68, 68, 0.1)', border: 'none', color: '#ef4444', padding: '6px', borderRadius: '4px', cursor: 'pointer' }}
                                                >
                                                    <X size={16} />
                                                </button>
                                            </div>
                                        </div>
                                        {role.manual_tasks && (
                                            <div style={{ marginTop: '15px' }}>
                                                <div className="stat-label" style={{ fontSize: '10px' }}>TASKS</div>
                                                <p style={{ fontSize: '11px', opacity: 0.6, margin: '4px 0' }}>
                                                    {Array.isArray(role.manual_tasks) ? role.manual_tasks.join(', ') : role.manual_tasks}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                )) : (
                                    <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '40px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px' }}>
                                        <p>No job roles found for this category.</p>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div style={{ textAlign: 'center', padding: '60px', border: '2px dashed rgba(255,255,255,0.05)', borderRadius: '20px' }}>
                                <BrainCircuit size={48} style={{ opacity: 0.1, marginBottom: '20px' }} />
                                <p style={{ opacity: 0.5 }}>Select a category to manage its job roles.</p>
                            </div>
                        )}
                    </div>
                )
            }

            {/* Job Role Modal */}
            {
                showRoleModal && (
                    <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                        <div className="glass-card" style={{ maxWidth: '500px', width: '90%', padding: '30px' }}>
                            <h2>{editingRole ? 'Edit' : 'Add'} Job Role</h2>
                            <form onSubmit={handleSaveRole}>
                                <div style={{ marginBottom: '15px' }}>
                                    <label className="stat-label">Role Name</label>
                                    <input
                                        className="glass-card"
                                        style={{ width: '100%', padding: '10px', background: 'var(--bg-dark)', color: 'white', marginTop: '5px' }}
                                        value={roleForm.role_name}
                                        onChange={e => setRoleForm({ ...roleForm, role_name: e.target.value })}
                                        required
                                    />
                                </div>
                                <div style={{ marginBottom: '15px' }}>
                                    <label className="stat-label">Department</label>
                                    <select
                                        className="glass-card"
                                        style={{ width: '100%', padding: '10px', background: 'var(--bg-dark)', color: 'white', marginTop: '5px' }}
                                        value={roleForm.department}
                                        onChange={e => setRoleForm({ ...roleForm, department: e.target.value })}
                                        required
                                    >
                                        <option value="Sales">Sales</option>
                                        <option value="Marketing">Marketing</option>
                                        <option value="Operations">Operations</option>
                                        <option value="Customer Support">Customer Support</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                                <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                                    <div>
                                        <label className="stat-label">Hours/Week</label>
                                        <input
                                            type="number"
                                            className="glass-card"
                                            style={{ width: '100%', padding: '10px', background: 'var(--bg-dark)', color: 'white', marginTop: '5px' }}
                                            value={roleForm.manual_hours_per_week}
                                            onChange={e => setRoleForm({ ...roleForm, manual_hours_per_week: e.target.value })}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="stat-label">Salary (INR)</label>
                                        <input
                                            type="number"
                                            className="glass-card"
                                            style={{ width: '100%', padding: '10px', background: 'var(--bg-dark)', color: 'white', marginTop: '5px' }}
                                            value={roleForm.average_monthly_salary_inr}
                                            onChange={e => setRoleForm({ ...roleForm, average_monthly_salary_inr: e.target.value })}
                                            required
                                        />
                                    </div>
                                </div>
                                <div style={{ marginBottom: '20px' }}>
                                    <label className="stat-label">Tasks (comma separated)</label>
                                    <textarea
                                        className="glass-card"
                                        style={{ width: '100%', padding: '10px', background: 'var(--bg-dark)', color: 'white', marginTop: '5px', height: '100px' }}
                                        value={roleForm.manual_tasks}
                                        onChange={e => setRoleForm({ ...roleForm, manual_tasks: e.target.value })}
                                    />
                                </div>
                                <div style={{ display: 'flex', gap: '10px' }}>
                                    <button type="submit" className="btn-primary" style={{ flex: 1 }}>Save</button>
                                    <button type="button" className="nav-link" style={{ flex: 1 }} onClick={() => setShowRoleModal(false)}>Cancel</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )
            }
            {
                activeTab === 'usage-reports' && (
                    <div className="glass-card" style={{ padding: '30px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                            <h2>Agent Usage Analytics (Daily)</h2>
                            <button className="btn-primary" onClick={fetchUsageStats}>Refresh</button>
                        </div>
                        {usageStats.length === 0 ? (
                            <div className="stat-card" style={{ textAlign: 'center', padding: '40px' }}>
                                <p style={{ color: 'rgba(255,255,255,0.6)' }}>No usage logs found yet. Once users interact with agents, data will appear here.</p>
                            </div>
                        ) : (
                            <div style={{ overflowX: 'auto' }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                    <thead>
                                        <tr style={{ textAlign: 'left', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                                            <th style={{ padding: '12px' }}>Date</th>
                                            <th style={{ padding: '12px' }}>Agent/App ID</th>
                                            <th style={{ padding: '12px' }}>Name</th>
                                            <th style={{ padding: '12px' }}>Daily Launches</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {usageStats.sort((a, b) => new Date(b.date) - new Date(a.date)).map((log, idx) => (
                                            <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                                <td style={{ padding: '12px' }}>{log.date}</td>
                                                <td style={{ padding: '12px' }}>{log.id}</td>
                                                <td style={{ padding: '12px' }}>{log.name || 'Unknown'}</td>
                                                <td style={{ padding: '12px' }}>
                                                    <span className="badge" style={{ background: 'var(--primary)', color: 'white', padding: '4px 12px', borderRadius: '12px' }}>
                                                        {log.count}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )
            }
            {
                activeTab === 'revenue-assumptions' && (
                    <div className="glass-card" style={{ padding: '30px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                            <div>
                                <h2 style={{ margin: 0 }}>Configure <span className="gradient-text">Revenue Assumptions</span></h2>
                                <p style={{ margin: '5px 0 0', opacity: 0.7 }}>Configure appropriate revenue drivers and values per department for Best Practice simulations.</p>
                            </div>
                            <button className="btn-primary" onClick={fetchRevenueAssumptions}>Reload</button>
                        </div>

                        {assumptionsLoading ? (
                            <p style={{ textAlign: 'center', padding: '40px' }}>Loading assumptions...</p>
                        ) : revenueAssumptions ? (
                            <form onSubmit={handleSaveRevenueAssumptions}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>

                                    {/* Sales Card */}
                                    <div className="glass-card" style={{ padding: '20px', background: 'rgba(255,255,255,0.02)' }}>
                                        <h3 style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '10px', color: 'var(--primary)' }}>Sales Department</h3>
                                        <p style={{ fontSize: '13px', opacity: 0.6 }}>Formula: {revenueAssumptions.Sales?.formula}</p>
                                        <div style={{ marginTop: '15px', maxWidth: '400px' }}>
                                            <label className="stat-label">Revenue Generated per Employee (₹ / year)</label>
                                            <input
                                                type="number"
                                                className="glass-card"
                                                style={{ width: '100%', padding: '10px', background: 'var(--bg-dark)', color: 'white', marginTop: '5px' }}
                                                value={revenueAssumptions.Sales?.revenue_per_employee || 0}
                                                onChange={e => setRevenueAssumptions({
                                                    ...revenueAssumptions,
                                                    Sales: { ...revenueAssumptions.Sales, revenue_per_employee: parseFloat(e.target.value) || 0 }
                                                })}
                                            />
                                        </div>
                                    </div>

                                    {/* Marketing Card */}
                                    <div className="glass-card" style={{ padding: '20px', background: 'rgba(255,255,255,0.02)' }}>
                                        <h3 style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '10px', color: 'var(--primary)' }}>Marketing Department</h3>
                                        <p style={{ fontSize: '13px', opacity: 0.6 }}>Formula: {revenueAssumptions.Marketing?.formula}</p>
                                        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', marginTop: '15px' }}>
                                            <div>
                                                <label className="stat-label">Leads Generated per Employee / year</label>
                                                <input
                                                    type="number"
                                                    className="glass-card"
                                                    style={{ width: '100%', padding: '10px', background: 'var(--bg-dark)', color: 'white', marginTop: '5px' }}
                                                    value={revenueAssumptions.Marketing?.leads_per_employee || 0}
                                                    onChange={e => setRevenueAssumptions({
                                                        ...revenueAssumptions,
                                                        Marketing: { ...revenueAssumptions.Marketing, leads_per_employee: parseFloat(e.target.value) || 0 }
                                                    })}
                                                />
                                            </div>
                                            <div>
                                                <label className="stat-label">Conversion Rate (0.0 to 1.0)</label>
                                                <input
                                                    type="number"
                                                    step="0.01"
                                                    className="glass-card"
                                                    style={{ width: '100%', padding: '10px', background: 'var(--bg-dark)', color: 'white', marginTop: '5px' }}
                                                    value={revenueAssumptions.Marketing?.conversion_rate || 0}
                                                    onChange={e => setRevenueAssumptions({
                                                        ...revenueAssumptions,
                                                        Marketing: { ...revenueAssumptions.Marketing, conversion_rate: parseFloat(e.target.value) || 0 }
                                                    })}
                                                />
                                            </div>
                                            <div>
                                                <label className="stat-label">Average Customer Value (₹)</label>
                                                <input
                                                    type="number"
                                                    className="glass-card"
                                                    style={{ width: '100%', padding: '10px', background: 'var(--bg-dark)', color: 'white', marginTop: '5px' }}
                                                    value={revenueAssumptions.Marketing?.average_customer_value || 0}
                                                    onChange={e => setRevenueAssumptions({
                                                        ...revenueAssumptions,
                                                        Marketing: { ...revenueAssumptions.Marketing, average_customer_value: parseFloat(e.target.value) || 0 }
                                                    })}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Operations Card */}
                                    <div className="glass-card" style={{ padding: '20px', background: 'rgba(255,255,255,0.02)' }}>
                                        <h3 style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '10px', color: 'var(--primary)' }}>Operations Department</h3>
                                        <p style={{ fontSize: '13px', opacity: 0.6 }}>Formula: {revenueAssumptions.Operations?.formula}</p>
                                        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', marginTop: '15px' }}>
                                            <div>
                                                <label className="stat-label">Capacity (Units) per Employee / year</label>
                                                <input
                                                    type="number"
                                                    className="glass-card"
                                                    style={{ width: '100%', padding: '10px', background: 'var(--bg-dark)', color: 'white', marginTop: '5px' }}
                                                    value={revenueAssumptions.Operations?.capacity_per_employee || 0}
                                                    onChange={e => setRevenueAssumptions({
                                                        ...revenueAssumptions,
                                                        Operations: { ...revenueAssumptions.Operations, capacity_per_employee: parseFloat(e.target.value) || 0 }
                                                    })}
                                                />
                                            </div>
                                            <div>
                                                <label className="stat-label">Utilization Rate (0.0 to 1.0)</label>
                                                <input
                                                    type="number"
                                                    step="0.01"
                                                    className="glass-card"
                                                    style={{ width: '100%', padding: '10px', background: 'var(--bg-dark)', color: 'white', marginTop: '5px' }}
                                                    value={revenueAssumptions.Operations?.utilization_rate || 0}
                                                    onChange={e => setRevenueAssumptions({
                                                        ...revenueAssumptions,
                                                        Operations: { ...revenueAssumptions.Operations, utilization_rate: parseFloat(e.target.value) || 0 }
                                                    })}
                                                />
                                            </div>
                                            <div>
                                                <label className="stat-label">Average Revenue per Unit (₹)</label>
                                                <input
                                                    type="number"
                                                    className="glass-card"
                                                    style={{ width: '100%', padding: '10px', background: 'var(--bg-dark)', color: 'white', marginTop: '5px' }}
                                                    value={revenueAssumptions.Operations?.average_revenue_per_unit || 0}
                                                    onChange={e => setRevenueAssumptions({
                                                        ...revenueAssumptions,
                                                        Operations: { ...revenueAssumptions.Operations, average_revenue_per_unit: parseFloat(e.target.value) || 0 }
                                                    })}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Customer Support Card */}
                                    <div className="glass-card" style={{ padding: '20px', background: 'rgba(255,255,255,0.02)' }}>
                                        <h3 style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '10px', color: 'var(--primary)' }}>Customer Support Department</h3>
                                        <p style={{ fontSize: '13px', opacity: 0.6 }}>Formula: {revenueAssumptions.CustomerSupport?.formula}</p>
                                        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', marginTop: '15px' }}>
                                            <div>
                                                <label className="stat-label">Customers Retained per Employee / year</label>
                                                <input
                                                    type="number"
                                                    className="glass-card"
                                                    style={{ width: '100%', padding: '10px', background: 'var(--bg-dark)', color: 'white', marginTop: '5px' }}
                                                    value={revenueAssumptions.CustomerSupport?.customers_retained_per_employee || 0}
                                                    onChange={e => setRevenueAssumptions({
                                                        ...revenueAssumptions,
                                                        CustomerSupport: { ...revenueAssumptions.CustomerSupport, customers_retained_per_employee: parseFloat(e.target.value) || 0 }
                                                    })}
                                                />
                                            </div>
                                            <div>
                                                <label className="stat-label">Average Customer Value (₹)</label>
                                                <input
                                                    type="number"
                                                    className="glass-card"
                                                    style={{ width: '100%', padding: '10px', background: 'var(--bg-dark)', color: 'white', marginTop: '5px' }}
                                                    value={revenueAssumptions.CustomerSupport?.average_customer_value || 0}
                                                    onChange={e => setRevenueAssumptions({
                                                        ...revenueAssumptions,
                                                        CustomerSupport: { ...revenueAssumptions.CustomerSupport, average_customer_value: parseFloat(e.target.value) || 0 }
                                                    })}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Other Card */}
                                    <div className="glass-card" style={{ padding: '20px', background: 'rgba(255,255,255,0.02)' }}>
                                        <h3 style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '10px', color: 'var(--primary)' }}>Other Departments</h3>
                                        <p style={{ fontSize: '13px', opacity: 0.6 }}>Formula: {revenueAssumptions.Other?.formula}</p>
                                        <div style={{ marginTop: '15px', maxWidth: '400px' }}>
                                            <label className="stat-label">Revenue Driver Multiplier (₹ / year)</label>
                                            <input
                                                type="number"
                                                className="glass-card"
                                                style={{ width: '100%', padding: '10px', background: 'var(--bg-dark)', color: 'white', marginTop: '5px' }}
                                                value={revenueAssumptions.Other?.revenue_driver_multiplier || 0}
                                                onChange={e => setRevenueAssumptions({
                                                    ...revenueAssumptions,
                                                    Other: { ...revenueAssumptions.Other, revenue_driver_multiplier: parseFloat(e.target.value) || 0 }
                                                })}
                                            />
                                        </div>
                                    </div>

                                </div>

                                <div style={{ marginTop: '30px', textAlign: 'center' }}>
                                    <button type="submit" className="btn-primary" style={{ padding: '12px 40px' }}>
                                        Save Assumptions Configuration
                                    </button>
                                </div>

                                {saveAssumptionsSuccess && (
                                    <div style={{ color: '#10b981', textAlign: 'center', marginTop: '15px', fontWeight: '600' }}>
                                        {saveAssumptionsSuccess}
                                    </div>
                                )}
                            </form>
                        ) : (
                            <p style={{ textAlign: 'center', padding: '40px' }}>Could not load configuration parameters.</p>
                        )}
                    </div>
                )
            }

            {activeTab === 'workflow-orchestrator' && <OrchestrationChecker />}
        </div>
    )
}

export default AdminDashboard
