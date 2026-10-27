import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { UserPlus, Shield, Building2, User, Sparkles, CheckCircle2, ArrowRight, Hash, Lock, Mail, UserCheck } from 'lucide-react'
import API_BASE_URL from '../config/api'

const Register = () => {
    const [formData, setFormData] = useState({
        username: '',
        password: '',
        userId: '',
        role: 'USER', // 'USER', 'CLIENT', 'ADMIN', 'EXPERT'
        email: '',
        experienceYears: '3',
        companyName: '',
        industry: 'Technology & Logistics',
        region: 'HQ'
    })
    const [error, setError] = useState('')
    const [successMessage, setSuccessMessage] = useState('')
    const [registeredUser, setRegisteredUser] = useState(null)
    const [loading, setLoading] = useState(false)
    const navigate = useNavigate()

    const handleRoleChange = (selectedRole) => {
        setFormData(prev => ({ ...prev, role: selectedRole }))
        setError('')
        setSuccessMessage('')
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)
        setError('')
        setSuccessMessage('')

        if (!formData.username.trim()) {
            setError('Please enter a username')
            setLoading(false)
            return
        }

        if (!formData.password) {
            setError('Please enter a password')
            setLoading(false)
            return
        }

        if (formData.role === 'USER' && !formData.userId.trim()) {
            setError('Please enter your User ID (e.g. 1690)')
            setLoading(false)
            return
        }

        try {
            const payload = {
                username: formData.username.trim(),
                password: formData.password,
                role: formData.role,
                userId: formData.userId.trim(),
                fullName: formData.username.trim(),
                email: formData.email.trim() || (formData.username.includes('@') ? formData.username.trim() : `${formData.username.trim()}@platform.local`),
                experienceYears: formData.experienceYears,
                companyName: formData.companyName.trim() || formData.username.trim(),
                industry: formData.industry,
                region: formData.region
            }

            const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })
            const data = await response.json()

            if (response.ok) {
                // Prompt browser to save credentials
                if (window.PasswordCredential && navigator.credentials && navigator.credentials.store) {
                    try {
                        const cred = new window.PasswordCredential({
                            id: formData.username.trim(),
                            password: formData.password,
                            name: formData.username.trim()
                        });
                        navigator.credentials.store(cred).catch(() => {});
                    } catch (cErr) {}
                }

                setRegisteredUser({
                    identifier: formData.role === 'USER' && formData.userId ? formData.userId : formData.username,
                    role: formData.role,
                    token: data.token,
                    user: data.user
                })
                setSuccessMessage(`Account created successfully as ${formData.role}! You can now login using your credentials.`)
            } else {
                setError(data.error || 'Registration failed')
            }
        } catch (err) {
            setError('Server connection error. Please ensure backend is running.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '85vh', padding: '30px 15px' }}>
            <div className="glass-card" style={{ padding: '36px 32px', width: '100%', maxWidth: '480px', border: '1px solid rgba(255, 255, 255, 0.12)' }}>
                {/* Header */}
                <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                    <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'rgba(99, 102, 241, 0.15)', border: '1px solid rgba(99, 102, 241, 0.3)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '12px' }}>
                        <UserPlus size={28} color="var(--primary)" />
                    </div>
                    <h2 style={{ margin: 0, fontSize: '24px', fontWeight: '800' }}>Create New Account</h2>
                    <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '6px' }}>
                        Register first to access the platform with your credentials
                    </p>
                </div>

                {/* Role Switcher Tabs */}
                <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)', marginBottom: '8px' }}>
                        Select Your Role:
                    </label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', background: 'rgba(15, 23, 42, 0.7)', padding: '5px', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                        {[
                            { key: 'USER', label: 'User', icon: <User size={14} /> },
                            { key: 'CLIENT', label: 'Client', icon: <Building2 size={14} /> },
                            { key: 'ADMIN', label: 'Admin', icon: <Shield size={14} /> },
                            { key: 'EXPERT', label: 'Expert', icon: <Sparkles size={14} /> }
                        ].map(r => (
                            <button
                                key={r.key}
                                type="button"
                                onClick={() => handleRoleChange(r.key)}
                                style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: '4px',
                                    padding: '9px 4px',
                                    borderRadius: '8px',
                                    border: 'none',
                                    background: formData.role === r.key ? 'var(--primary)' : 'transparent',
                                    color: formData.role === r.key ? '#fff' : 'var(--text-muted)',
                                    fontSize: '12px',
                                    fontWeight: formData.role === r.key ? '700' : '600',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s',
                                    boxShadow: formData.role === r.key ? '0 2px 10px rgba(99, 102, 241, 0.4)' : 'none'
                                }}
                            >
                                {r.icon}
                                <span>{r.label}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Error Banner */}
                {error && (
                    <div style={{ color: '#f87171', background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '12px 14px', borderRadius: '10px', marginBottom: '20px', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span>⚠️</span>
                            <span style={{ fontWeight: '600' }}>{error}</span>
                        </div>
                        {error.toLowerCase().includes('already registered') && (
                            <Link to="/login" style={{ color: '#818cf8', fontWeight: '700', textDecoration: 'underline', fontSize: '12px', marginLeft: 'auto' }}>
                                Sign In →
                            </Link>
                        )}
                    </div>
                )}

                {/* Success Banner */}
                {successMessage && (
                    <div style={{ color: '#34d399', background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '14px', borderRadius: '10px', marginBottom: '20px', fontSize: '13px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '700', marginBottom: '8px' }}>
                            <CheckCircle2 size={18} />
                            <span>{successMessage}</span>
                        </div>
                        <div style={{ fontSize: '12px', color: '#cbd5e1', marginBottom: '12px' }}>
                            Username/ID: <code>{registeredUser?.identifier}</code> | Role: <strong>{registeredUser?.role}</strong>
                        </div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                                type="button"
                                onClick={() => navigate('/login')}
                                className="btn-primary"
                                style={{ flex: 1, padding: '9px 12px', fontSize: '13px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px' }}
                            >
                                Go to Sign In <ArrowRight size={14} />
                            </button>
                        </div>
                    </div>
                )}

                <form id="register-form" name="registerForm" method="post" action="#" onSubmit={handleSubmit}>
                    {/* Username Field */}
                    <div style={{ marginBottom: '18px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <label htmlFor="reg-username" className="stat-label" style={{ fontSize: '12px', fontWeight: '600' }}>Username *</label>
                            <span style={{ fontSize: '11px', color: '#94a3b8' }}>Login identifier</span>
                        </div>
                        <input
                            type="text"
                            id="reg-username"
                            name="username"
                            className="glass-card"
                            style={{ width: '100%', padding: '12px 14px', background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(255, 255, 255, 0.12)', color: 'white', marginTop: '6px', borderRadius: '10px', fontSize: '14px' }}
                            placeholder="e.g. user_123, john_doe, or admin_user"
                            value={formData.username}
                            onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                            required
                            autoComplete="username"
                        />
                    </div>

                    {/* Password Field */}
                    <div style={{ marginBottom: '18px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <label htmlFor="reg-password" className="stat-label" style={{ fontSize: '12px', fontWeight: '600' }}>Password *</label>
                            <span style={{ fontSize: '11px', color: '#94a3b8' }}>Secure credentials</span>
                        </div>
                        <input
                            type="password"
                            id="reg-password"
                            name="password"
                            className="glass-card"
                            style={{ width: '100%', padding: '12px 14px', background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(255, 255, 255, 0.12)', color: 'white', marginTop: '6px', borderRadius: '10px', fontSize: '14px' }}
                            placeholder="Enter your password"
                            value={formData.password}
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            required
                            autoComplete="new-password"
                        />
                    </div>

                    {/* UserID Field (Specifically for USER role) */}
                    {formData.role === 'USER' && (
                        <div style={{ marginBottom: '18px', padding: '12px', background: 'rgba(99, 102, 241, 0.08)', border: '1px dashed rgba(99, 102, 241, 0.4)', borderRadius: '10px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <label className="stat-label" style={{ fontSize: '12px', fontWeight: '700', color: '#a5b4fc', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                    <Hash size={14} /> User ID (for users) *
                                </label>
                                <span style={{ fontSize: '11px', color: '#c7d2fe', fontWeight: '600' }}>e.g. 1690</span>
                            </div>
                            <input
                                type="text"
                                className="glass-card"
                                style={{ width: '100%', padding: '12px 14px', background: 'rgba(15, 23, 42, 0.7)', border: '1px solid rgba(99, 102, 241, 0.4)', color: 'white', marginTop: '6px', borderRadius: '8px', fontSize: '14px', fontWeight: '600' }}
                                placeholder="e.g. 1690 (Your unique User ID)"
                                value={formData.userId}
                                onChange={(e) => setFormData({ ...formData, userId: e.target.value })}
                                required
                            />
                            <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '5px' }}>
                                You can sign in directly using this UserID or your username after registering.
                            </div>
                        </div>
                    )}

                    {/* Email Field */}
                    <div style={{ marginBottom: '18px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <label className="stat-label" style={{ fontSize: '12px', fontWeight: '600' }}>Email Address</label>
                            <span style={{ fontSize: '11px', color: '#94a3b8' }}>Optional</span>
                        </div>
                        <input
                            type="email"
                            className="glass-card"
                            style={{ width: '100%', padding: '12px 14px', background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(255, 255, 255, 0.12)', color: 'white', marginTop: '6px', borderRadius: '10px', fontSize: '14px' }}
                            placeholder="e.g. user@company.com"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        />
                    </div>

                    {/* Role specific: CLIENT */}
                    {formData.role === 'CLIENT' && (
                        <>
                            <div style={{ marginBottom: '18px' }}>
                                <label className="stat-label" style={{ fontSize: '12px', fontWeight: '600' }}>Company Name</label>
                                <input
                                    type="text"
                                    className="glass-card"
                                    style={{ width: '100%', padding: '12px 14px', background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(255, 255, 255, 0.12)', color: 'white', marginTop: '6px', borderRadius: '10px', fontSize: '14px' }}
                                    placeholder="e.g. Apex Global Logistics"
                                    value={formData.companyName}
                                    onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                                />
                            </div>
                            <div style={{ marginBottom: '18px' }}>
                                <label className="stat-label" style={{ fontSize: '12px', fontWeight: '600' }}>Industry</label>
                                <input
                                    type="text"
                                    className="glass-card"
                                    style={{ width: '100%', padding: '12px 14px', background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(255, 255, 255, 0.12)', color: 'white', marginTop: '6px', borderRadius: '10px', fontSize: '14px' }}
                                    placeholder="e.g. Supply Chain & Logistics"
                                    value={formData.industry}
                                    onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                                />
                            </div>
                        </>
                    )}

                    {/* Role specific: EXPERT */}
                    {formData.role === 'EXPERT' && (
                        <div style={{ marginBottom: '18px' }}>
                            <label className="stat-label" style={{ fontSize: '12px', fontWeight: '600' }}>Professional Experience (Years)</label>
                            <input
                                type="number"
                                className="glass-card"
                                style={{ width: '100%', padding: '12px 14px', background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(255, 255, 255, 0.12)', color: 'white', marginTop: '6px', borderRadius: '10px', fontSize: '14px' }}
                                value={formData.experienceYears}
                                onChange={(e) => setFormData({ ...formData, experienceYears: e.target.value })}
                                min="0"
                                max="50"
                            />
                        </div>
                    )}

                    {/* Role specific: ADMIN */}
                    {formData.role === 'ADMIN' && (
                        <div style={{ marginBottom: '18px' }}>
                            <label className="stat-label" style={{ fontSize: '12px', fontWeight: '600' }}>Admin Region / Unit</label>
                            <input
                                type="text"
                                className="glass-card"
                                style={{ width: '100%', padding: '12px 14px', background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(255, 255, 255, 0.12)', color: 'white', marginTop: '6px', borderRadius: '10px', fontSize: '14px' }}
                                placeholder="e.g. HQ or APAC"
                                value={formData.region}
                                onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                            />
                        </div>
                    )}

                    <button
                        type="submit"
                        className="btn-primary"
                        style={{ width: '100%', padding: '14px', borderRadius: '10px', fontWeight: '700', fontSize: '14px', marginTop: '10px' }}
                        disabled={loading}
                    >
                        {loading ? 'Creating Account...' : `Register as ${formData.role}`}
                    </button>
                </form>

                {/* Footer Switcher */}
                <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '13px', color: 'var(--text-muted)' }}>
                    Already registered?{' '}
                    <Link to="/login" style={{ color: 'var(--primary)', textDecoration: 'none', fontWeight: '700' }}>
                        Login here
                    </Link>
                </div>
            </div>
        </div>
    )
}

export default Register
