import React, { useState, useEffect } from 'react'
import { Package, Search, PlusCircle, FileText, Send, Save, ArrowLeft, UserCircle } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import API_BASE_URL from '../config/api'

const FreeApps = () => {
    const [categories, setCategories] = useState([])
    const [selectedCategory, setSelectedCategory] = useState(null)
    const [apps, setApps] = useState([])
    const [loading, setLoading] = useState(true)
    const [view, setView] = useState('categories') // 'categories', 'apps', 'request', 'brd'
    const [appName, setAppName] = useState('')
    const [appDescription, setAppDescription] = useState('')
    const [generatedBRD, setGeneratedBRD] = useState('')
    const [generating, setGenerating] = useState(false)
    const navigate = useNavigate()

    const isAuthenticated = !!localStorage.getItem('token')

    const [searchTerm, setSearchTerm] = useState('')

    useEffect(() => {
        fetch(`${API_BASE_URL}/api/categories`)
            .then(res => res.json())
            .then(data => {
                setCategories(data)
                setLoading(false)
            })
    }, [])

    const filteredCategories = categories.filter(cat => {
        const matchesKeyword = cat.MAIN_CATEGORY?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            cat.SUB_CATEGORY?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            cat.TYPE?.toLowerCase().includes(searchTerm.toLowerCase());
        return matchesKeyword;
    })

    const handleCategorySelect = (category) => {
        setSelectedCategory(category)
        setLoading(true)
        fetch(`${API_BASE_URL}/api/apps/category/${category.ID}`)
            .then(res => res.json())
            .then(data => {
                setApps(data)
                setLoading(false)
                setView('apps')
            })
    }

    const handleGenerateBRD = async () => {
        if (!isAuthenticated) {
            alert('Please login to request an app')
            navigate('/login')
            return
        }
        setGenerating(true)
        try {
            const response = await fetch(`${API_BASE_URL}/api/apps/request/generate-brd`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    categoryName: selectedCategory.MAIN_CATEGORY,
                    description: appDescription
                })
            })
            const data = await response.json()
            setGeneratedBRD(data.brd)
            setView('brd')
        } catch (err) {
            console.error(err)
            alert('Error generating BRD')
        } finally {
            setGenerating(false)
        }
    }

    const logUsage = async (app) => {
        try {
            fetch(`${API_BASE_URL}/api/usage/log`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: app.ID, name: app.APP_NAME })
            }).catch(e => console.error('Ping error:', e));
        } catch (err) { console.error(err) }
    }

    const handleSaveRequest = async () => {
        try {
            const token = localStorage.getItem('token')
            const response = await fetch(`${API_BASE_URL}/api/apps/request/save`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    categoryId: selectedCategory.ID,
                    appName: appName,
                    description: appDescription,
                    brd: generatedBRD
                })
            })
            const data = await response.json()
            if (data.success) {
                alert('App request and BRD saved successfully!')
                setView('categories')
                setAppName('')
                setAppDescription('')
                setGeneratedBRD('')
            }
        } catch (err) {
            console.error(err)
            alert('Error saving request')
        }
    }

    const [appSearchTerm, setAppSearchTerm] = useState('')

    const filteredApps = apps.filter(app => {
        return app.APP_NAME?.toLowerCase().includes(appSearchTerm.toLowerCase()) ||
            app.DESCRIPTION?.toLowerCase().includes(appSearchTerm.toLowerCase());
    })

    return (
        <div className="container">
            <div className="hero">
                <h1>Free <span className="gradient-text">Software Apps</span></h1>
                <p>Browse official software or community-submitted features for your niche.</p>
            </div>

            {view === 'categories' && (
                <div>
                    <div className="glass-card" style={{ padding: '30px', marginBottom: '40px' }}>
                        <div style={{ position: 'relative' }}>
                            <input
                                type="text"
                                className="glass-card"
                                style={{ width: '100%', padding: '16px 16px 16px 48px', background: 'var(--bg-dark)', color: 'white' }}
                                placeholder="Search industry categories (e.g. Health, Education)..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                            <Search size={20} style={{ position: 'absolute', left: '16px', top: '18px', opacity: 0.5 }} />
                        </div>
                    </div>

                    <div className="grid">
                        {filteredCategories.map(cat => (
                            <div key={cat.ID} className="glass-card stat-card" onClick={() => handleCategorySelect(cat)} style={{ cursor: 'pointer' }}>
                                <div className="stat-label">{cat.TYPE}</div>
                                <h3>{cat.MAIN_CATEGORY}</h3>
                                <p style={{ color: 'var(--text-muted)' }}>{cat.SUB_CATEGORY}</p>
                            </div>
                        ))}
                    </div>

                    {filteredCategories.length === 0 && !loading && (
                        <div style={{ textAlign: 'center', padding: '60px' }}>
                            <Package size={64} style={{ opacity: 0.1, margin: '0 auto 20px' }} />
                            <p style={{ color: 'var(--text-muted)' }}>No categories found for "{searchTerm}"</p>
                        </div>
                    )}
                </div>
            )}

            {view === 'apps' && (
                <div>
                    <button className="nav-link" onClick={() => { setView('categories'); setAppSearchTerm(''); }} style={{ display: 'flex', alignItems: 'center', marginBottom: '20px', background: 'none', border: 'none' }}>
                        <ArrowLeft size={16} style={{ marginRight: '8px' }} /> Back to Categories
                    </button>
                    <h2>Solutions for {selectedCategory.MAIN_CATEGORY}</h2>

                    <div style={{ marginTop: '30px', marginBottom: '30px' }}>
                        <h3 style={{ marginBottom: '15px', color: 'var(--primary)', fontSize: '18px' }}>Recommended Additional Steps</h3>
                        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
                            <div className="glass-card stat-card" style={{ borderTop: '3px solid #3b82f6', padding: '15px' }}>
                                <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>1. Digital & Social Base</div>
                                <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Google Business Listing, FB, Insta, LinkedIn, WhatsApp, etc.</div>
                            </div>
                            <div className="glass-card stat-card" style={{ borderTop: '3px solid #10b981', padding: '15px' }}>
                                <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>2. Website Development</div>
                                <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Professional website design and development.</div>
                            </div>
                            <div className="glass-card stat-card" style={{ borderTop: '3px solid #8b5cf6', padding: '15px' }}>
                                <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>3. Applications</div>
                                <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Custom software, web, and mobile app solutions.</div>
                            </div>
                            <div className="glass-card stat-card" style={{ borderTop: '3px solid #f59e0b', padding: '15px' }}>
                                <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>4. AI Agents</div>
                                <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Intelligent chatbots and AI-driven automation.</div>
                            </div>
                        </div>
                    </div>

                    <div className="glass-card" style={{ padding: '20px', margin: '30px 0', position: 'relative' }}>
                        <input
                            type="text"
                            className="glass-card"
                            style={{ width: '100%', padding: '12px 12px 12px 40px', background: 'var(--bg-dark)', color: 'white' }}
                            placeholder={`Search ${selectedCategory.MAIN_CATEGORY} solutions...`}
                            value={appSearchTerm}
                            onChange={(e) => setAppSearchTerm(e.target.value)}
                        />
                        <Search size={18} style={{ position: 'absolute', left: '32px', top: '34px', opacity: 0.3 }} />
                    </div>

                    <div style={{ marginTop: '30px' }}>
                        {loading ? <p>Loading solutions...</p> : (
                            <div className="grid">
                                {filteredApps.filter(a => a.source === 'OFFICIAL').map(app => (
                                    <div key={app.ID} className="glass-card stat-card" style={{ borderTop: '4px solid var(--primary)' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                            <div className="stat-label">Official App</div>
                                            {app.CLIENT_COUNT > 0 && (
                                                <div style={{ fontSize: '11px', color: 'var(--primary)', fontWeight: 'bold' }}>⭐ {app.CLIENT_COUNT}+ Users</div>
                                            )}
                                        </div>
                                        <h3>{app.APP_NAME}</h3>
                                        <p>{app.DESCRIPTION}</p>
                                        <div style={{ marginTop: '20px' }}>
                                            <a href={app.GITHUB_LINK} target="_blank" rel="noreferrer" onClick={() => logUsage(app)} className="btn-primary" style={{ textDecoration: 'none', display: 'inline-block' }}>Visit GitHub</a>
                                        </div>
                                    </div>
                                ))}

                                {filteredApps.filter(a => a.source === 'REQUEST').map(app => (
                                    <div key={app.ID} className="glass-card stat-card" style={{ borderTop: '4px solid var(--secondary)' }}>
                                        <div className="stat-label">User Submitted</div>
                                        <h3>{app.APP_NAME}</h3>
                                        <p style={{ color: 'var(--text-muted)' }}>{app.DESCRIPTION}</p>
                                        <div style={{ marginTop: 'auto', paddingTop: '15px', color: 'var(--secondary)', fontSize: '12px', fontWeight: 'bold' }}>
                                            STATUS: {app.status}
                                        </div>
                                    </div>
                                ))}

                                <div className="glass-card stat-card" style={{ borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center', textAlign: 'center', cursor: 'pointer' }} onClick={() => setView('request')}>
                                    <PlusCircle size={40} color="var(--primary)" />
                                    <h3 style={{ marginTop: '10px' }}>Submit New Feature</h3>
                                    <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Request a custom app or feature for this category</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {view === 'request' && (
                <div className="glass-card" style={{ maxWidth: '600px', margin: '0 auto', padding: '40px' }}>
                    <button className="nav-link" onClick={() => setView('apps')} style={{ display: 'flex', alignItems: 'center', marginBottom: '20px', background: 'none', border: 'none' }}>
                        <ArrowLeft size={16} style={{ marginRight: '8px' }} /> Back
                    </button>
                    <h2>New Feature Request: {selectedCategory.MAIN_CATEGORY}</h2>

                    {!isAuthenticated && <div style={{ color: '#f59e0b', background: 'rgba(245, 158, 11, 0.1)', padding: '12px', borderRadius: '8px', marginBottom: '20px', fontSize: '14px' }}>Note: You must login to submit your request.</div>}

                    <div style={{ marginTop: '24px' }}>
                        <label className="stat-label">App/Feature Name</label>
                        <input
                            type="text"
                            className="glass-card"
                            style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white', marginTop: '8px', marginBottom: '20px' }}
                            placeholder="e.g. Predictive POS Upgrade"
                            value={appName}
                            onChange={(e) => setAppName(e.target.value)}
                        />

                        <label className="stat-label">Describe your application needs</label>
                        <textarea
                            className="glass-card"
                            style={{ width: '100%', height: '150px', background: 'var(--bg-dark)', color: 'white', padding: '16px', marginTop: '10px', fontSize: '16px' }}
                            placeholder="e.g. I need an inventory management system that integrates with local delivery partners..."
                            value={appDescription}
                            onChange={(e) => setAppDescription(e.target.value)}
                        />
                        <button
                            className="btn-primary"
                            style={{ width: '100%', marginTop: '20px', opacity: generating ? 0.7 : 1 }}
                            onClick={handleGenerateBRD}
                            disabled={generating || !appDescription}
                        >
                            {generating ? 'Generating BRD with AI...' : 'Generate BRD Document'}
                        </button>
                    </div>
                </div>
            )}

            {view === 'brd' && (
                <div className="glass-card" style={{ maxWidth: '900px', margin: '0 auto', padding: '40px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <h2>Review Business Requirements</h2>
                        <button className="btn-primary" onClick={handleSaveRequest} style={{ display: 'flex', alignItems: 'center' }}>
                            <Save size={18} style={{ marginRight: '8px' }} /> Save Official Request
                        </button>
                    </div>
                    <textarea
                        className="glass-card"
                        style={{ width: '100%', height: '500px', background: 'var(--bg-dark)', color: 'white', padding: '24px', fontSize: '15px', lineHeight: '1.6', fontFamily: 'monospace' }}
                        value={generatedBRD}
                        onChange={(e) => setGeneratedBRD(e.target.value)}
                    />
                </div>
            )}
        </div>
    )
}

export default FreeApps
