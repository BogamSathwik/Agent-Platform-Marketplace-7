import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { LogIn, UserPlus, Shield } from 'lucide-react'
import API_BASE_URL from '../config/api'

const Login = ({ onLogin }) => {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loginRole, setLoginRole] = useState('USER') // 'USER', 'EXPERT', 'ADMIN'
    const [error, setError] = useState('')
    const navigate = useNavigate()

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        try {
            const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password, loginRole })
            })
            const data = await response.json()
            if (response.ok) {
                localStorage.setItem('token', data.token)
                localStorage.setItem('user', JSON.stringify(data.user))
                localStorage.setItem('role', data.role)
                onLogin(data)
                if (data.role === 'ADMIN') navigate('/admin')
                else if (data.role === 'EXPERT') navigate('/expert-dashboard')
                else navigate('/')
            } else {
                setError(data.error || 'Login failed')
            }
        } catch (err) {
            setError('Server connection error')
        }
    }

    return (
        <div className="container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
            <div className="glass-card" style={{ padding: '40px', width: '100%', maxWidth: '400px' }}>
                <div style={{ textAlign: 'center', marginBottom: '30px' }}>
                    <LogIn size={48} color="var(--primary)" style={{ marginBottom: '16px' }} />
                    <h2>Portal Login</h2>
                    <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Please select your role to continue</p>
                </div>

                <div style={{ display: 'flex', gap: '5px', marginBottom: '30px', background: 'var(--bg-dark)', padding: '5px', borderRadius: '12px' }}>
                    {['CLIENT', 'USER', 'EXPERT', 'ADMIN'].map(r => (
                        <button
                            key={r}
                            type="button"
                            onClick={() => setLoginRole(r)}
                            style={{
                                flex: 1,
                                padding: '10px',
                                borderRadius: '8px',
                                border: 'none',
                                background: loginRole === r ? 'var(--primary)' : 'transparent',
                                color: 'white',
                                fontSize: '10px',
                                fontWeight: 'bold',
                                cursor: 'pointer',
                                transition: '0.3s'
                            }}
                        >
                            {r}
                        </button>
                    ))}
                </div>

                {error && <div style={{ color: '#ef4444', background: 'rgba(239, 68, 68, 0.1)', padding: '12px', borderRadius: '8px', marginBottom: '20px', fontSize: '14px' }}>{error}</div>}

                <form onSubmit={handleSubmit}>
                    <div style={{ marginBottom: '20px' }}>
                        <label className="stat-label">{loginRole === 'ADMIN' ? 'Username' : 'Email Address'}</label>
                        <input
                            type={loginRole === 'ADMIN' ? 'text' : 'email'}
                            className="glass-card"
                            style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white', marginTop: '8px' }}
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>
                    <div style={{ marginBottom: '30px' }}>
                        <label className="stat-label">Password</label>
                        <input
                            type="password"
                            className="glass-card"
                            style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white', marginTop: '8px' }}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button className="btn-primary" style={{ width: '100%' }}>Sign In</button>
                </form>

                <div style={{ marginTop: '30px', textAlign: 'center', fontSize: '14px', color: 'var(--text-muted)' }}>
                    Don't have an account? <Link to="/register" style={{ color: 'var(--primary)', textDecoration: 'none' }}>Register here</Link>
                </div>
            </div>
        </div>
    )
}

export default Login
