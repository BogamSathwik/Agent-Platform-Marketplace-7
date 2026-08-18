import React, { useState, useEffect } from 'react'
import { TrendingDown, Users, Clock, IndianRupee } from 'lucide-react'
import API_BASE_URL from '../config/api'

const ROICalculator = () => {
    const [categories, setCategories] = useState([])
    const [selectedCategory, setSelectedCategory] = useState('')
    const [jobRoles, setJobRoles] = useState([])
    const [selectedRole, setSelectedRole] = useState(null)
    const [headcount, setHeadcount] = useState(1)

    useEffect(() => {
        fetch(`${API_BASE_URL}/api/categories`)
            .then(res => res.json())
            .then(data => setCategories(data))
    }, [])

    useEffect(() => {
        if (selectedCategory) {
            fetch(`${API_BASE_URL}/api/categories/${selectedCategory}/job-roles`)
                .then(res => res.json())
                .then(data => setJobRoles(data))
        }
    }, [selectedCategory])

    const handleRoleChange = (e) => {
        const role = jobRoles.find(r => r.job_role_id === parseInt(e.target.value))
        setSelectedRole(role)
    }

    const calculateSavings = () => {
        if (!selectedRole) return { monthly: 0, annual: 0 }
        const monthly = selectedRole.average_monthly_salary_inr * headcount * 0.6 // Assuming 60% automation impact
        return {
            monthly: Math.round(monthly),
            annual: Math.round(monthly * 12)
        }
    }

    const savings = calculateSavings()

    return (
        <div className="container">
            <div className="hero">
                <h1>AI <span className="gradient-text">ROI Calculator</span></h1>
                <p>Quantify the potential cost savings and efficiency gains of implementing AI Agents in your workforce.</p>
            </div>

            <div className="grid">
                <div className="glass-card stat-card" style={{ gridColumn: 'span 1' }}>
                    <h3 style={{ marginBottom: '20px' }}>Configuration</h3>

                    <div style={{ marginBottom: '20px' }}>
                        <label className="stat-label" style={{ display: 'block', marginBottom: '8px' }}>Industry Sector</label>
                        <select
                            style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white', border: '1px solid var(--glass-border)', borderRadius: '8px' }}
                            onChange={(e) => setSelectedCategory(e.target.value)}
                        >
                            <option value="">Select Industry</option>
                            {categories.map(cat => (
                                <option key={cat.ID} value={cat.ID}>{cat.MAIN_CATEGORY} - {cat.SUB_CATEGORY}</option>
                            ))}
                        </select>
                    </div>

                    <div style={{ marginBottom: '20px' }}>
                        <label className="stat-label" style={{ display: 'block', marginBottom: '8px' }}>Manual Job Role</label>
                        <select
                            style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white', border: '1px solid var(--glass-border)', borderRadius: '8px' }}
                            onChange={handleRoleChange}
                        >
                            <option value="">Select Role</option>
                            {jobRoles.map(role => (
                                <option key={role.job_role_id} value={role.job_role_id}>{role.role_name}</option>
                            ))}
                        </select>
                    </div>

                    <div style={{ marginBottom: '20px' }}>
                        <label className="stat-label" style={{ display: 'block', marginBottom: '8px' }}>Current Headcount</label>
                        <input
                            type="number"
                            value={headcount}
                            min="1"
                            onChange={(e) => setHeadcount(e.target.value)}
                            style={{ width: '100%', padding: '12px', background: 'var(--bg-dark)', color: 'white', border: '1px solid var(--glass-border)', borderRadius: '8px' }}
                        />
                    </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', gridColumn: 'span 2' }}>
                    <div className="glass-card stat-card" style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
                        <div>
                            <div className="stat-label">Estimated Annual Savings</div>
                            <div className="stat-value" style={{ fontSize: '64px', marginTop: '10px' }}>
                                <IndianRupee size={48} style={{ verticalAlign: 'middle' }} />
                                {savings.annual.toLocaleString()}
                            </div>
                            <p style={{ color: 'var(--text-muted)', marginTop: '10px' }}>Based on 60% automation of {selectedRole?.role_name || 'selected role'}</p>
                        </div>
                    </div>

                    <div className="grid">
                        <div className="glass-card stat-card">
                            <div className="stat-label">Monthly Savings</div>
                            <div className="stat-value">₹{savings.monthly.toLocaleString()}</div>
                        </div>
                        <div className="glass-card stat-card">
                            <div className="stat-label">Automation Impact</div>
                            <div className="stat-value">60%</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default ROICalculator
