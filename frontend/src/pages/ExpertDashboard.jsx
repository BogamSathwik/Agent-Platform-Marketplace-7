import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Briefcase, Award, CheckCircle, Clock, Save, Plus, Trash2, BookOpen, FileText } from 'lucide-react'
import API_BASE_URL from '../config/api'

const ExpertDashboard = () => {
    const [profile, setProfile] = useState(null)
    const [contracts, setContracts] = useState([])
    const [openContracts, setOpenContracts] = useState([])
    const [projects, setProjects] = useState([])
    const [loading, setLoading] = useState(true)
    const [certifying, setCertifying] = useState(false)
    const [certName, setCertName] = useState('')
    const [registerModal, setRegisterModal] = useState(false)
    const [registerForm, setRegisterForm] = useState({ targetName: '', targetType: 'APP', price: '', description: '' })
    const [registerFile, setRegisterFile] = useState(null)
    const [registerDocType, setRegisterDocType] = useState('TR')
    const navigate = useNavigate()

    useEffect(() => {
        fetchData()
    }, [])

    const fetchData = async () => {
        const token = localStorage.getItem('token')
        try {
            const [profileRes, contractsRes, openRes] = await Promise.all([
                fetch(`${API_BASE_URL}/api/expert/profile`, { headers: { 'Authorization': `Bearer ${token}` } }),
                fetch(`${API_BASE_URL}/api/expert/contracts`, { headers: { 'Authorization': `Bearer ${token}` } }),
                fetch(`${API_BASE_URL}/api/expert/contracts/open`, { headers: { 'Authorization': `Bearer ${token}` } })
            ])
            const profileData = await profileRes.json()
            const contractsData = await contractsRes.json()
            const openData = await openRes.json()

            if (profileData.onboarding_status !== 'ONBOARDED') {
                navigate('/expert-onboarding')
                return
            }

            setProfile(profileData)
            setContracts(contractsData)
            setOpenContracts(openData)
            setProjects(profileData.portfolio_projects || [])
            setLoading(false)
        } catch (err) {
            console.error(err)
            setLoading(false)
        }
    }

    const handleAddProject = () => {
        setProjects([...projects, { name: '', description: '', link: '' }])
    }

    const handleSavePortfolio = async () => {
        const token = localStorage.getItem('token')
        const res = await fetch(`${API_BASE_URL}/api/expert/portfolio`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ projects })
        })
        if (res.ok) alert('Portfolio updated!')
    }

    const handleTakeCertification = async (e) => {
        e.preventDefault()
        if (!certName) return
        setCertifying(true)
        const token = localStorage.getItem('token')
        const res = await fetch(`${API_BASE_URL}/api/expert/certify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ certName })
        })
        if (res.ok) {
            alert('Congratulations! Certification added to your profile.')
            setCertName('')
            fetchData()
        }
        setCertifying(false)
    }

    const handleRegisterProject = async (e) => {
        if (e) e.preventDefault()
        console.log('Expert registering project...', registerForm)
        const token = localStorage.getItem('token')

        const contractData = {
            targetName: registerForm.targetName,
            targetType: registerForm.targetType,
            price: registerForm.price,
            br_document: registerForm.description,
            expertId: null, // Goes to open bidding
            expertName: null
        }

        const res = await fetch(`${API_BASE_URL}/api/contracts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(contractData)
        })

        if (res.ok) {
            const data = await res.json()
            const newContractId = data.contractId

            // If there's a file to upload
            if (registerFile && newContractId) {
                const formData = new FormData()
                formData.append('file', registerFile)
                formData.append('docType', registerDocType)
                await fetch(`${API_BASE_URL}/api/contracts/${newContractId}/documents`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}` },
                    body: formData
                })
            }

            alert('Project registered successfully for open bidding!')
            setRegisterModal(false)
            setRegisterForm({ targetName: '', targetType: 'APP', price: '', description: '' })
            setRegisterFile(null)
            setRegisterDocType('TR')
            fetchData() // Refresh open contracts
        } else {
            alert('Failed to register project.')
        }
    }

    const handleUploadDocument = async (contractId) => {
        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const type = prompt('Document Type (e.g. BR, TR, Deployment Plan):', 'TR');
            if (type === null) return;

            const formData = new FormData();
            formData.append('file', file);
            formData.append('docType', type);
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_BASE_URL}/api/contracts/${contractId}/documents`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData
            });

            if (res.ok) {
                alert('Document uploaded successfully!');
                fetchData();
            } else {
                const errData = await res.json().catch(() => ({}));
                alert(`Upload failed: ${errData.error || 'Server error'}`);
            }
        };
        fileInput.click();
    }

    if (loading) return <div className="container">Loading dashboard...</div>

    return (
        <div className="container">
            <div className="hero" style={{ textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', position: 'relative' }}>
                <div>
                    <h1>Expert <span className="gradient-text">Console</span></h1>
                    <p>Manage your assigned implementations, certifications, and portfolio.</p>
                </div>
                <div className="glass-card" style={{ padding: '15px 30px', textAlign: 'center' }}>
                    <div className="stat-label">Earnings (Pending)</div>
                    <div className="stat-value" style={{ fontSize: '24px' }}>$0.00</div>
                </div>
            </div>

            <div className="grid" style={{ gridTemplateColumns: '1.5fr 1fr', gap: '40px', marginTop: '40px' }}>
                {/* Assigned Contracts */}
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                        <Briefcase color="var(--primary)" />
                        <h2 style={{ margin: 0 }}>Active Implementations</h2>
                    </div>
                    {contracts.length === 0 ? (
                        <div className="glass-card" style={{ padding: '40px', textAlign: 'center' }}>
                            <p style={{ color: 'var(--text-muted)' }}>No projects assigned yet. Complete certifications to get listed!</p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                            {contracts.map(contract => (
                                <div key={contract._id} className="glass-card" style={{ padding: '24px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                                        <div className="stat-label">{contract.targetType} PROJECT</div>
                                        <div style={{ padding: '4px 8px', borderRadius: '4px', background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', fontSize: '10px', fontWeight: 'bold' }}>{contract.status}</div>
                                    </div>
                                    <h3 style={{ margin: '0 0 10px 0' }}>{contract.targetName}</h3>
                                    <div style={{ display: 'flex', gap: '20px', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '15px' }}>
                                        <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><Clock size={14} /> Started: {new Date(contract.createdAt).toLocaleDateString()}</span>
                                    </div>

                                    {contract.documents?.length > 0 && (
                                        <div style={{ marginTop: '15px', padding: '15px', background: 'rgba(255,255,255,0.02)', borderRadius: '10px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                                                <div className="stat-label" style={{ fontSize: '11px', color: 'var(--primary)', fontWeight: 'bold' }}>PROJECT ARTIFACTS (BR, TR, USE CASES)</div>
                                                <button
                                                    onClick={() => handleUploadDocument(contract._id)}
                                                    style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '11px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                                                >
                                                    <Plus size={12} /> Upload New
                                                </button>
                                            </div>
                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                                                {contract.documents.map((doc, idx) => (
                                                    <a key={idx} href={`${API_BASE_URL}${doc.path}`} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 12px', background: 'var(--bg-dark)', borderRadius: '6px', border: '1px solid var(--glass-border)', fontSize: '12px', textDecoration: 'none', color: 'var(--primary)' }}>
                                                        <FileText size={14} /> {doc.type}
                                                    </a>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    {(!contract.documents || contract.documents.length === 0) && (
                                        <button
                                            onClick={() => handleUploadDocument(contract._id)}
                                            className="nav-link"
                                            style={{ marginTop: '15px', width: '100%', padding: '10px', fontSize: '12px', border: '1px dashed var(--glass-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                                        >
                                            <Plus size={14} /> Upload Project Artifacts (BR, TR, USE CASES)
                                        </button>
                                    )}
                                    <button className="btn-primary" style={{ marginTop: '20px', fontSize: '12px', padding: '8px 16px' }}>Update Progress</button>
                                </div>
                            ))}
                        </div>
                    )}

                    <div style={{ marginTop: '50px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <Briefcase color="var(--secondary)" />
                                <h2 style={{ margin: 0 }}>Open Bidding Opportunities</h2>
                            </div>
                            <button
                                className="nav-link"
                                style={{ padding: '8px 16px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px', border: '1px solid var(--secondary)' }}
                                onClick={() => setRegisterModal(true)}
                            >
                                <Plus size={16} /> Post New Project
                            </button>
                        </div>
                        {openContracts.length === 0 ? (
                            <p style={{ opacity: 0.5, fontStyle: 'italic' }}>No open projects at the moment.</p>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                                {openContracts.map(contract => (
                                    <div key={contract._id} className="glass-card" style={{ padding: '24px', border: '1px solid rgba(99, 102, 241, 0.2)' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                                            <div className="stat-label">BIDDING OPEN</div>
                                            <div style={{ fontWeight: 'bold', color: 'var(--primary)' }}>{contract.price}</div>
                                        </div>
                                        <h3 style={{ margin: '0 0 5px 0' }}>{contract.targetName}</h3>
                                        <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '15px' }}>{contract.targetType} Implementation</p>

                                        <div style={{ display: 'flex', gap: '10px' }}>
                                            <input
                                                type="number"
                                                placeholder="Hours Estimate"
                                                className="glass-card"
                                                style={{ flex: 1, padding: '10px', background: 'var(--bg-dark)', color: 'white', fontSize: '13px' }}
                                                id={`hours-${contract._id}`}
                                            />
                                            <button
                                                className="btn-primary"
                                                style={{ fontSize: '12px', padding: '10px 20px' }}
                                                onClick={async () => {
                                                    const hours = document.getElementById(`hours-${contract._id}`).value;
                                                    if (!hours) return alert("Please enter hours");
                                                    const token = localStorage.getItem('token');
                                                    const res = await fetch(`${API_BASE_URL}/api/expert/contracts/${contract._id}/bid`, {
                                                        method: 'POST',
                                                        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                                                        body: JSON.stringify({ hours, message: 'I am interested in this project' })
                                                    });
                                                    if (res.ok) {
                                                        alert("Bid submitted successfully!");
                                                        fetchData();
                                                    }
                                                }}
                                            >
                                                Submit Bid
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div style={{ marginTop: '60px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                            <Award color="var(--secondary)" />
                            <h2 style={{ margin: 0 }}>My Certifications</h2>
                        </div>
                        <div className="glass-card" style={{ padding: '30px' }}>
                            <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
                                {profile.certifications?.map((cert, i) => (
                                    <div key={i} className="glass-card" style={{ padding: '15px', background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.2)', textAlign: 'center' }}>
                                        <CheckCircle size={24} color="#10b981" style={{ margin: '0 auto 10px' }} />
                                        <div style={{ fontWeight: 'bold', fontSize: '14px' }}>{cert.name}</div>
                                        <div style={{ fontSize: '10px', opacity: 0.6 }}>{new Date(cert.date).toLocaleDateString()}</div>
                                    </div>
                                ))}
                            </div>

                            <form onSubmit={handleTakeCertification} style={{ marginTop: '30px', borderTop: '1px solid var(--glass-border)', paddingTop: '30px' }}>
                                <h3 style={{ fontSize: '16px', marginBottom: '15px' }}>Take New Certification Quiz</h3>
                                <div style={{ display: 'flex', gap: '10px' }}>
                                    <select
                                        className="glass-card"
                                        style={{ flex: 1, padding: '12px', background: 'var(--bg-dark)', color: 'white' }}
                                        value={certName}
                                        onChange={e => setCertName(e.target.value)}
                                    >
                                        <option value="">-- Select Domain --</option>
                                        <option value="AI Agent Integration Specialist">AI Agent Integration Specialist</option>
                                        <option value="React Full-Stack Developer">React Full-Stack Developer</option>
                                        <option value="LLM Prompt Engineer">LLM Prompt Engineer</option>
                                        <option value="Process Automation Expert">Process Automation Expert</option>
                                    </select>
                                    <button className="btn-primary" type="submit" disabled={certifying}>
                                        {certifying ? 'Processing...' : 'Start Assessment'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>

                {/* Portfolio Management */}
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                        <BookOpen color="var(--primary)" />
                        <h2 style={{ margin: 0 }}>Project Experience</h2>
                    </div>
                    <div className="glass-card" style={{ padding: '30px' }}>
                        <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '20px' }}>Showcase your best past projects to attract more clients.</p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            {projects.map((p, i) => (
                                <div key={i} className="glass-card" style={{ padding: '20px', background: 'rgba(255,255,255,0.02)' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                                        <label style={{ fontSize: '12px', fontWeight: 'bold' }}>Project #{i + 1}</label>
                                        <Trash2 size={16} color="#ef4444" cursor="pointer" onClick={() => setProjects(projects.filter((_, idx) => idx !== i))} />
                                    </div>
                                    <input
                                        className="glass-card"
                                        style={{ width: '100%', padding: '10px', background: 'var(--bg-dark)', color: 'white', marginBottom: '8px', fontSize: '14px' }}
                                        placeholder="Project Name"
                                        value={p.name}
                                        onChange={e => {
                                            const newP = [...projects];
                                            newP[i].name = e.target.value;
                                            setProjects(newP);
                                        }}
                                    />
                                    <textarea
                                        className="glass-card"
                                        style={{ width: '100%', padding: '10px', background: 'var(--bg-dark)', color: 'white', marginBottom: '8px', fontSize: '13px', height: '60px' }}
                                        placeholder="Brief description..."
                                        value={p.description}
                                        onChange={e => {
                                            const newP = [...projects];
                                            newP[i].description = e.target.value;
                                            setProjects(newP);
                                        }}
                                    />
                                    <input
                                        className="glass-card"
                                        style={{ width: '100%', padding: '10px', background: 'var(--bg-dark)', color: 'white', fontSize: '13px' }}
                                        placeholder="Live link or GitHub"
                                        value={p.link}
                                        onChange={e => {
                                            const newP = [...projects];
                                            newP[i].link = e.target.value;
                                            setProjects(newP);
                                        }}
                                    />
                                </div>
                            ))}
                        </div>

                        <button onClick={handleAddProject} className="nav-link" style={{ width: '100%', marginTop: '20px', padding: '10px', border: '1px dashed var(--glass-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                            <Plus size={16} /> Add Experience
                        </button>

                        <button onClick={handleSavePortfolio} className="btn-primary" style={{ width: '100%', marginTop: '30px' }}>
                            <Save size={18} style={{ marginRight: '8px' }} /> Save Portfolio
                        </button>
                    </div>
                </div>
            </div>

            {registerModal && (
                <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
                    <div className="glass-card" style={{ maxWidth: '500px', width: '100%', padding: '40px', position: 'relative' }}>
                        <button onClick={() => setRegisterModal(false)} style={{ position: 'absolute', right: '20px', top: '20px', background: 'none', border: 'none', color: 'white', cursor: 'pointer', fontSize: '24px' }}>
                            &times;
                        </button>
                        <h2>Post New <span className="gradient-text">Project</span></h2>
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

                            <div style={{ marginBottom: '25px', padding: '20px', border: '1px dashed var(--glass-border)', borderRadius: '12px', background: 'rgba(99, 102, 241, 0.05)' }}>
                                <div className="stat-label" style={{ color: 'var(--primary)', fontWeight: 'bold', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px' }}>
                                    <FileText size={16} /> INITIAL PROJECT ARTIFACT (OPTIONAL)
                                </div>
                                <div className="grid" style={{ gridTemplateColumns: '1fr 2fr', gap: '15px' }}>
                                    <div>
                                        <label className="stat-label" style={{ fontSize: '10px' }}>DOC TYPE</label>
                                        <select className="glass-card" style={{ width: '100%', padding: '8px', background: 'var(--bg-dark)', color: 'white', fontSize: '12px' }} value={registerDocType} onChange={e => setRegisterDocType(e.target.value)}>
                                            <option value="TR">TR (Technical Req)</option>
                                            <option value="BR">BR (Business Req)</option>
                                            <option value="USE_CASE">Use Case</option>
                                            <option value="USER_STORIES">User Stories</option>
                                        </select>
                                    </div>
                                    <div style={{ position: 'relative' }}>
                                        <label className="stat-label" style={{ fontSize: '10px' }}>UPLOAD FILE</label>
                                        <input
                                            type="file"
                                            onChange={e => setRegisterFile(e.target.files[0])}
                                            style={{ width: '100%', fontSize: '12px', color: 'var(--text-muted)' }}
                                        />
                                        {registerFile && (
                                            <div style={{ fontSize: '10px', color: 'var(--primary)', marginTop: '5px' }}>
                                                Selected: {registerFile.name}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="btn-primary"
                                style={{ width: '100%', padding: '12px', cursor: 'pointer', pointerEvents: 'auto' }}
                            >
                                Submit to Open Bidding
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}

export default ExpertDashboard
