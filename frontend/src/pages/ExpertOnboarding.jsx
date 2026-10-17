import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle, Circle, Clock, Award, Code, BookOpen, BrainCircuit, Rocket, AlertTriangle } from 'lucide-react'
import API_BASE_URL from '../config/api'

const ExpertOnboarding = () => {
    const navigate = useNavigate()
    const [profile, setProfile] = useState(null)
    const [loading, setLoading] = useState(true)
    const [updating, setUpdating] = useState(false)

    useEffect(() => {
        fetchProfile()
    }, [])

    const fetchProfile = async () => {
        const token = localStorage.getItem('token')
        try {
            const res = await fetch(`${API_BASE_URL}/api/expert/profile`, {
                headers: { 'Authorization': `Bearer ${token}` }
            })
            const data = await res.json()
            setProfile(data)
            setLoading(false)
        } catch (err) {
            console.error(err)
            setLoading(false)
        }
    }

    const updateOnboarding = async (step, value) => {
        setUpdating(true)
        const token = localStorage.getItem('token')
        try {
            let updatedProgress = { ...profile.onboarding_progress }

            if (step === 'dummy_projects') {
                updatedProgress.dummy_projects = value
            } else {
                updatedProgress[step] = { status: 'SUBMITTED', submittedAt: new Date() }
            }

            const res = await fetch(`${API_BASE_URL}/api/expert/onboarding/update`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ onboarding_progress: updatedProgress })
            })

            if (res.ok) fetchProfile()
        } catch (err) { console.error(err) }
        finally { setUpdating(false) }
    }

    const handleAddDummyProject = async () => {
        const projectName = prompt("Enter dummy project name:")
        if (!projectName) return

        const project = {
            name: projectName,
            submittedAt: new Date(),
            status: 'SUBMITTED',
            quality_score: Math.floor(Math.random() * 20) + 80, // Mock score 80-100
            time_taken: Math.floor(Math.random() * 5) + 2 // Mock days
        }

        const currentProjects = profile.onboarding_progress.dummy_projects || []
        updateOnboarding('dummy_projects', [...currentProjects, project])
    }

    if (loading) return <div className="container">Loading onboarding status...</div>

    const isHighExp = profile.experience_years >= 5
    const progress = profile.onboarding_progress || { online_test: { status: 'NOT_STARTED' }, machine_test: { status: 'LOCKED' }, dummy_projects: [] }

    const getStatusUI = (status) => {
        switch (status) {
            case 'SUBMITTED': return <div style={{ color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '13px' }}><Clock size={16} /> Pending Approval</div>
            case 'APPROVED': return <div style={{ color: '#10b981', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '13px' }}><CheckCircle size={16} /> Approved</div>
            case 'REJECTED': return <div style={{ color: '#ef4444', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '13px' }}><AlertTriangle size={16} /> Rejected (Try Again)</div>
            case 'LOCKED': return <div style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px' }}><Circle size={14} /> Locked</div>
            default: return null
        }
    }

    return (
        <div className="container" style={{ maxWidth: '800px' }}>
            <div className="hero" style={{ textAlign: 'center', marginBottom: '60px' }}>
                <h1>Expert <span className="gradient-text">Onboarding</span></h1>
                <p>Welcome, {profile.name}. Please complete the required steps to start accepting projects.</p>
                <div style={{ marginTop: '20px', display: 'inline-block', padding: '8px 20px', borderRadius: '30px', background: 'var(--glass-bg)', border: '1px solid var(--glass-border)', fontSize: '14px', color: 'var(--primary)' }}>
                    Experience: {profile.experience_years} Years
                </div>
            </div>

            {isHighExp ? (
                <div className="glass-card" style={{ padding: '40px', textAlign: 'center' }}>
                    <Award size={64} color="var(--primary)" style={{ marginBottom: '24px' }} />
                    <h2>Verification in Progress</h2>
                    <p style={{ color: 'var(--text-muted)', marginBottom: '30px' }}>Our team is currently verifying your professional background and portfolio.</p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', justifyContent: 'center', color: '#f59e0b' }}>
                        <Clock size={20} />
                        <span style={{ fontWeight: 'bold' }}>Status: {profile.onboarding_status}</span>
                    </div>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
                    {/* Online Assessment */}
                    <div className="glass-card" style={{ padding: '30px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                                <BrainCircuit size={32} color="var(--secondary)" />
                                <div>
                                    <h3 style={{ margin: 0 }}>Step 1: Online Assessment</h3>
                                    <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>Validate your domain expertise.</p>
                                </div>
                            </div>
                            {progress.online_test.status === 'NOT_STARTED' || progress.online_test.status === 'REJECTED' ? (
                                <button className="btn-primary" onClick={() => updateOnboarding('online_test')} disabled={updating}>Start Test</button>
                            ) : getStatusUI(progress.online_test.status)}
                        </div>
                    </div>

                    {/* Machine Coding Test */}
                    <div className="glass-card" style={{ padding: '30px', opacity: (progress.machine_test?.status === 'LOCKED' || !progress.machine_test) ? 0.5 : 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                                <Code size={32} color="var(--primary)" />
                                <div>
                                    <h3 style={{ margin: 0 }}>Step 2: Machine Coding Test</h3>
                                    <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>Solve a real problem using our APIs.</p>
                                </div>
                            </div>
                            {progress.machine_test?.status === 'NOT_STARTED' || progress.machine_test?.status === 'REJECTED' ? (
                                <button className="btn-primary" onClick={() => updateOnboarding('machine_test')} disabled={updating || progress.online_test.status !== 'APPROVED'}>Start Machine Test</button>
                            ) : getStatusUI(progress.machine_test?.status)}
                        </div>
                    </div>

                    {/* Dummy Projects */}
                    <div className="glass-card" style={{ padding: '30px', opacity: progress.machine_test?.status !== 'APPROVED' ? 0.5 : 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '20px' }}>
                            <Rocket size={32} color="#10b981" />
                            <div>
                                <h3 style={{ margin: 0 }}>Step 3: Dummy Projects (3 Required)</h3>
                                <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>Deliver projects to prove your quality and speed.</p>
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                            {[1, 2, 3].map(i => (
                                <div key={i} style={{ flex: 1, height: '8px', borderRadius: '4px', background: progress.dummy_projects?.filter(p => p.status === 'APPROVED').length >= i ? '#10b981' : (progress.dummy_projects?.length >= i ? '#f59e0b' : 'var(--bg-dark)') }}></div>
                            ))}
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                            {progress.dummy_projects?.map((proj, i) => (
                                <div key={i} style={{ background: 'rgba(255,255,255,0.03)', padding: '15px', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                        <div style={{ fontWeight: 'bold' }}>{proj.name}</div>
                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Quality: {proj.quality_score}% | Delivery: {proj.time_taken} days</div>
                                    </div>
                                    {getStatusUI(proj.status)}
                                </div>
                            ))}
                            {progress.dummy_projects?.length < 3 && progress.machine_test?.status === 'APPROVED' && (
                                <button className="btn-primary" style={{ background: 'transparent', border: '1px dashed var(--glass-border)', color: 'var(--text-main)' }} onClick={handleAddDummyProject} disabled={updating}>+ Submit Dummy Project</button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {profile.onboarding_status === 'ONBOARDED' && (
                <div className="glass-card" style={{ marginTop: '40px', padding: '30px', border: '1px solid #10b981', textAlign: 'center' }}>
                    <h2 style={{ color: '#10b981' }}>Onboarding Complete!</h2>
                    <p>You have successfully been verified and approved in i3techno platform.</p>
                    <button className="btn-primary" onClick={() => navigate('/expert-dashboard')}>Go to Console</button>
                </div>
            )}
        </div>
    )
}

export default ExpertOnboarding
