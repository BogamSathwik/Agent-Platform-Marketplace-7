import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { UserPlus } from 'lucide-react'
import API_BASE_URL from '../config/api'

const Register = () => {
    const [formData, setFormData] = useState({ fullName: '', email: '', password: '', role: 'USER', experienceYears: '' })
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const navigate = useNavigate()

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)
        setError('')
        try {
            const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })
            const data = await response.json()
            if (response.ok) {
                if (data.token) {
                    localStorage.setItem('token', data.token)
                    localStorage.setItem('role', data.role || formData.role)
                    localStorage.setItem('user', JSON.stringify(data.user || { name: formData.fullName, email: formData.email }))
                }
                alert('Account created successfully!')
                navigate('/my-implementations')
            } else {
                setError(data.error || 'Registration failed')
            }
        } catch (err) {
            setError('Server connection error')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
            <div className="glass-card" style={{ padding: '40px', width: '100%', maxWidth: '400px' }}>
                <div style={{ textAlign: 'center', marginBottom: '30px' }}>
                    <UserPlus size={48} color="var(--secondary)" style={{ marginBottom: '16px' }} />
                    <h2>Create Account</h2>
                </div>

                <div style={{ display: 'flex', gap: '5px', marginBottom: '30px', background: 'var(--bg-dark)', padding: '5px', borderRadius: '12px' }}>
                    <button
                        type="button"
                        onClick={() => setFormData({ ...formData, role: 'CLIENT' })}
                        style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', background: formData.role === 'CLIENT' ? 'var(--secondary)' : 'transparent', color: 'white', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
                    >
                        I am a Client
                    </button>
                    <button
                        type="button"
                        onClick={() => setFormData({ ...formData, role: 'USER' })}
                        style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', background: formData.role === 'USER' ? 'var(--secondary)' : 'transparent', color: 'white', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
                    >
                        I am a User
                    </button>
                    <button
                        type="button"
                        onClick={() => setFormData({ ...formData, role: 'EXPERT' })}
                        style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', background: formData.role === 'EXPERT' ? 'var(--secondary)' : 'transparent', color: 'white', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
                    >
                        I am an Expert
                    </button>
                </div>

                {error && <div style={{ color: '#ef4444', background: 'rgba(239, 68, 68, 0.1)', padding: '12px', borderRadius: '8px', marginBottom: '20px', fontSize: '14px' }}>{error}</div>}

                <form onSubmit={handleSubmit}>
                    <div style={{ marginBottom: '20px' }}>
                        <label className="stat-label">Full Name</label>
                        <input
                            type="text"
                            className="glass-card"
                            style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white', marginTop: '8px' }}
                            value={formData.fullName}
                            onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                            required
                        />
                    </div>
                    {formData.role === 'EXPERT' && (
                        <div style={{ marginBottom: '20px' }}>
                            <label className="stat-label">Professional Experience (Years)</label>
                            <input
                                type="number"
                                className="glass-card"
                                style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white', marginTop: '8px' }}
                                value={formData.experienceYears}
                                onChange={(e) => setFormData({ ...formData, experienceYears: e.target.value })}
                                required
                                min="0"
                                max="50"
                            />
                        </div>
                    )}
                    <div style={{ marginBottom: '20px' }}>
                        <label className="stat-label">Email Address</label>
                        <input
                            type="email"
                            className="glass-card"
                            style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white', marginTop: '8px' }}
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            required
                        />
                    </div>
                    <div style={{ marginBottom: '30px' }}>
                        <label className="stat-label">Password</label>
                        <input
                            type="password"
                            className="glass-card"
                            style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white', marginTop: '8px' }}
                            value={formData.password}
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            required
                        />
                    </div>

                    <button className="btn-primary" style={{ width: '100%' }} disabled={loading}>
                        {loading ? 'Creating Account...' : 'Register Now'}
                    </button>
                </form>

                <div style={{ marginTop: '30px', textAlign: 'center', fontSize: '14px', color: 'var(--text-muted)' }}>
                    Already have an account? <Link to="/login" style={{ color: 'var(--primary)', textDecoration: 'none' }}>Login here</Link>
                </div>
            </div>
        </div>
    )
}

export default Register
