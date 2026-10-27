import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { LogIn, Shield, Building2, User, Sparkles, CheckCircle2, UserPlus } from 'lucide-react'
import API_BASE_URL from '../config/api'

const Login = ({ onLogin }) => {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loginRole, setLoginRole] = useState('USER') // 'CLIENT', 'USER', 'EXPERT', 'ADMIN'
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const [filledNotice, setFilledNotice] = useState('')
    const navigate = useNavigate()

    const sampleAccounts = {
        ADMIN: [
            { user: 'tester_admin', pass: 'admin123', desc: 'HQ System Administrator' },
            { user: 'admin_test', pass: 'admin123', desc: 'Central Platform Admin' },
            { user: 'admin_bangalore', pass: 'admin_bangalore', desc: 'Regional Operations Admin' }
        ],
        CLIENT: [
            { user: 'CLI-1001', pass: 'client123', desc: 'Apex Global Logistics' },
            { user: 'CLI-1002', pass: 'client123', desc: 'FinServe Capital Partners' },
            { user: 'CLI-1003', pass: 'client123', desc: 'Starlight Retail Brands' }
        ],
        USER: [
            { user: 'test@example.com', pass: 'password123', desc: 'Internal Platform User' }
        ],
        EXPERT: [
            { user: 'expert@company.com', pass: 'password123', desc: 'Certified AI Specialist' }
        ]
    }

    const handleFillCredentials = (accUser, accPass) => {
        setEmail(accUser)
        setPassword(accPass)
        setError('')
        setFilledNotice(`Loaded ${accUser} into username & password`)
        setTimeout(() => setFilledNotice(''), 3500)
    }

    const getFieldDetails = () => {
        switch (loginRole) {
            case 'ADMIN':
                return {
                    label: 'Admin Username',
                    placeholder: 'e.g. tester_admin or admin_test',
                    hint: 'Verified against admins table'
                }
            case 'CLIENT':
                return {
                    label: 'Client ID, Username, or Email',
                    placeholder: 'e.g. CLI-1001, contact@apexlogistics.com, or username',
                    hint: 'Marketplace access'
                }
            case 'EXPERT':
                return {
                    label: 'Expert Username or Email',
                    placeholder: 'e.g. expert@company.com or username',
                    hint: 'Access expert console & reviews'
                }
            default:
                return {
                    label: 'Username, User ID, or Email',
                    placeholder: 'e.g. 1690, test@example.com, or username',
                    hint: 'Login with User ID, username, or email'
                }
        }
    }

    const fieldInfo = getFieldDetails()

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setLoading(true)
        try {
            const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: email.trim(), password, loginRole })
            })
            const data = await response.json()
            if (response.ok) {
                // Prompt browser to save credentials via W3C Credential Management API
                if (window.PasswordCredential && navigator.credentials && navigator.credentials.store) {
                    try {
                        const cred = new window.PasswordCredential({
                            id: email.trim(),
                            password: password,
                            name: (data.user && (data.user.username || data.user.name)) || email.trim()
                        });
                        await navigator.credentials.store(cred).catch(() => {});
                    } catch (cErr) {
                        // Silently handle if browser restricts
                    }
                }

                localStorage.setItem('token', data.token)
                localStorage.setItem('user', JSON.stringify(data.user))
                localStorage.setItem('role', data.role)
                if (data.user?.clientId) {
                    localStorage.setItem('clientId', data.user.clientId)
                } else {
                    localStorage.removeItem('clientId')
                }
                onLogin(data)

                if (data.role === 'ADMIN') navigate('/admin')
                else if (data.role === 'EXPERT') navigate('/expert-dashboard')
                else if (data.role === 'CLIENT') navigate('/marketplace')
                else navigate('/')
            } else {
                setError(data.error || 'Login failed')
            }
        } catch (err) {
            setError('Server connection error. Please ensure the backend is running.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
            <div className="glass-card" style={{ padding: '36px', width: '100%', maxWidth: '440px', border: '1px solid rgba(255, 255, 255, 0.12)' }}>
                {/* Top Navigation: Sign In / Register */}
                <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', background: 'rgba(15, 23, 42, 0.6)', padding: '4px', borderRadius: '10px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                    <button
                        type="button"
                        style={{
                            flex: 1,
                            padding: '9px',
                            borderRadius: '8px',
                            border: 'none',
                            background: 'var(--primary)',
                            color: '#fff',
                            fontWeight: '700',
                            fontSize: '13px',
                            cursor: 'default',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px'
                        }}
                    >
                        <LogIn size={15} /> Sign In
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate('/register')}
                        style={{
                            flex: 1,
                            padding: '9px',
                            borderRadius: '8px',
                            border: 'none',
                            background: 'transparent',
                            color: 'var(--text-muted)',
                            fontWeight: '600',
                            fontSize: '13px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            transition: 'all 0.2s'
                        }}
                    >
                        <UserPlus size={15} /> Register / Sign Up
                    </button>
                </div>

                <div style={{ textAlign: 'center', marginBottom: '22px' }}>
                    <div style={{ width: '52px', height: '52px', borderRadius: '16px', background: 'rgba(99, 102, 241, 0.15)', border: '1px solid rgba(99, 102, 241, 0.3)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '12px' }}>
                        <LogIn size={26} color="var(--primary)" />
                    </div>
                    <h2 style={{ margin: 0, fontSize: '22px', fontWeight: '800' }}>Portal Login</h2>
                    <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '5px' }}>Select your account role to continue</p>
                </div>

                {/* Role Switcher Tabs */}
                <div style={{ display: 'flex', gap: '6px', marginBottom: '24px', background: 'rgba(15, 23, 42, 0.7)', padding: '5px', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                    {[
                        { key: 'CLIENT', label: 'Client' },
                        { key: 'USER', label: 'User' },
                        { key: 'ADMIN', label: 'Admin' },
                        { key: 'EXPERT', label: 'Expert' }
                    ].map(r => (
                        <button
                            key={r.key}
                            type="button"
                            onClick={() => { setLoginRole(r.key); setError(''); setFilledNotice(''); }}
                            style={{
                                flex: 1,
                                padding: '9px 4px',
                                borderRadius: '8px',
                                border: 'none',
                                background: loginRole === r.key ? 'var(--primary)' : 'transparent',
                                color: loginRole === r.key ? '#fff' : 'var(--text-muted)',
                                fontSize: '12px',
                                fontWeight: loginRole === r.key ? '700' : '600',
                                cursor: 'pointer',
                                transition: 'all 0.2s',
                                boxShadow: loginRole === r.key ? '0 2px 10px rgba(99, 102, 241, 0.4)' : 'none'
                            }}
                        >
                            {r.label}
                        </button>
                    ))}
                </div>

                {error && (
                    <div style={{ color: '#f87171', background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '12px 14px', borderRadius: '10px', marginBottom: '20px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span>⚠️</span>
                        <span>{error}</span>
                    </div>
                )}

                {filledNotice && (
                    <div style={{ color: '#34d399', background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '10px 14px', borderRadius: '10px', marginBottom: '20px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <CheckCircle2 size={16} />
                        <span>{filledNotice}</span>
                    </div>
                )}

                <form id="login-form" name="loginForm" method="post" action="#" onSubmit={handleSubmit}>
                    <div style={{ marginBottom: '20px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <label htmlFor="username" className="stat-label" style={{ fontSize: '12px', fontWeight: '600' }}>{fieldInfo.label}</label>
                            <span style={{ fontSize: '11px', color: '#94a3b8' }}>{fieldInfo.hint}</span>
                        </div>
                        <input
                            type="text"
                            id="username"
                            name="username"
                            className="glass-card"
                            style={{ width: '100%', padding: '12px 14px', background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(255, 255, 255, 0.12)', color: 'white', marginTop: '8px', borderRadius: '10px', fontSize: '14px' }}
                            value={email}
                            placeholder={fieldInfo.placeholder}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            autoComplete="username"
                        />
                    </div>
                    <div style={{ marginBottom: '24px' }}>
                        <label htmlFor="password" className="stat-label" style={{ fontSize: '12px', fontWeight: '600' }}>Password</label>
                        <input
                            type="password"
                            id="password"
                            name="password"
                            className="glass-card"
                            style={{ width: '100%', padding: '12px 14px', background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(255, 255, 255, 0.12)', color: 'white', marginTop: '8px', borderRadius: '10px', fontSize: '14px' }}
                            value={password}
                            placeholder="Enter your password"
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            autoComplete="current-password"
                        />
                    </div>

                    <button
                        type="submit"
                        id="login-submit"
                        className="btn-primary"
                        style={{ width: '100%', padding: '13px', borderRadius: '10px', fontWeight: '700', fontSize: '14px' }}
                        disabled={loading}
                    >
                        {loading ? 'Verifying...' : `Sign In as ${loginRole}`}
                    </button>

                    {/* Prominent Register Button directly in Login section */}
                    <button
                        type="button"
                        onClick={() => navigate('/register')}
                        style={{
                            width: '100%',
                            marginTop: '10px',
                            padding: '11px',
                            borderRadius: '10px',
                            background: 'rgba(99, 102, 241, 0.1)',
                            border: '1px solid rgba(99, 102, 241, 0.3)',
                            color: '#e0e7ff',
                            fontWeight: '600',
                            fontSize: '13px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                        }}
                    >
                        <UserPlus size={16} color="var(--primary)" />
                        First time? Register New Account
                    </button>
                </form>

                {/* Clickable Quick-Fill Test Accounts */}
                <div style={{ marginTop: '24px', padding: '14px', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                        <span style={{ fontWeight: '700', color: '#e2e8f0', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Sparkles size={14} color="var(--primary)" /> Quick-Fill Test Accounts:
                        </span>
                        <span style={{ fontSize: '10px', color: '#94a3b8' }}>Click any card to auto-fill</span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                        {(sampleAccounts[loginRole] || []).map((acc, idx) => (
                            <div
                                key={idx}
                                onClick={() => handleFillCredentials(acc.user, acc.pass)}
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    padding: '9px 12px',
                                    borderRadius: '8px',
                                    background: 'rgba(15, 23, 42, 0.55)',
                                    border: '1px solid rgba(255, 255, 255, 0.08)',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s ease',
                                    userSelect: 'none'
                                }}
                                onMouseEnter={e => {
                                    e.currentTarget.style.background = 'rgba(99, 102, 241, 0.18)';
                                    e.currentTarget.style.borderColor = 'rgba(99, 102, 241, 0.45)';
                                    e.currentTarget.style.transform = 'translateY(-1px)';
                                }}
                                onMouseLeave={e => {
                                    e.currentTarget.style.background = 'rgba(15, 23, 42, 0.55)';
                                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                                    e.currentTarget.style.transform = 'translateY(0)';
                                }}
                                title="Click to fill into fields above"
                            >
                                <div>
                                    <div style={{ fontSize: '12px', fontWeight: '700', color: '#f8fafc' }}>
                                        <code>{acc.user}</code>
                                        <span style={{ color: '#94a3b8', fontWeight: '400', marginLeft: '6px', fontSize: '11px' }}>
                                            pw: <code>{acc.pass}</code>
                                        </span>
                                    </div>
                                    <div style={{ fontSize: '10px', color: '#a5b4fc', marginTop: '2px' }}>{acc.desc}</div>
                                </div>
                                <span style={{
                                    fontSize: '11px',
                                    fontWeight: '700',
                                    background: 'rgba(99, 102, 241, 0.25)',
                                    border: '1px solid rgba(99, 102, 241, 0.4)',
                                    color: '#c7d2fe',
                                    padding: '3px 8px',
                                    borderRadius: '6px'
                                }}>
                                    Use
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '13px', color: 'var(--text-muted)' }}>
                    Don't have an account? <Link to="/register" style={{ color: 'var(--primary)', textDecoration: 'none', fontWeight: '600' }}>Register here</Link>
                </div>
            </div>
        </div>
    )
}

export default Login


