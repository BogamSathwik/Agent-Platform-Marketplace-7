import React, { useState, useEffect } from 'react'
import { 
    Building2, Target, TrendingUp, Cpu, Clock, Zap, CheckCircle2, AlertCircle, 
    ChevronDown, ChevronUp, BarChart3, Coins, ShieldAlert, Award, FileText, ArrowRight 
} from 'lucide-react'
import API_BASE_URL from '../config/api'

const CaseStudies = () => {
    const [studies, setStudies] = useState([])
    const [loading, setLoading] = useState(true)
    const [selectedIndustry, setSelectedIndustry] = useState('ALL')
    const [expandedStudies, setExpandedStudies] = useState({})

    useEffect(() => {
        fetch(`${API_BASE_URL}/api/case-studies`)
            .then(res => res.json())
            .then(data => {
                setStudies(data)
                setLoading(false)
            })
            .catch(err => {
                console.error(err)
                setLoading(false)
            })
    }, [])

    const toggleExpand = (id) => {
        setExpandedStudies(prev => ({
            ...prev,
            [id]: !prev[id]
        }))
    }

    // Get unique industries for filtering
    const industries = ['ALL', ...new Set(studies.map(s => s.industry_name || s.MAIN_CATEGORY || 'Other').filter(Boolean))]

    const filteredStudies = studies.filter(s => {
        if (selectedIndustry === 'ALL') return true
        const industry = s.industry_name || s.MAIN_CATEGORY || 'Other'
        return industry === selectedIndustry
    })

    // Format currency helper
    const formatCurrency = (val) => {
        if (val === undefined || val === null || val === 'N/A' || val === '') return 'Not Available'
        const num = parseFloat(val)
        if (isNaN(num)) return 'Not Available'
        if (num === 0) return 'INR 0'
        return `INR ${num.toLocaleString('en-IN')}`
    }

    // Format percentage helper
    const formatPercent = (val) => {
        if (val === undefined || val === null || val === 'N/A' || val === '') return 'Not Available'
        const num = parseFloat(val)
        if (isNaN(num)) return 'Not Available'
        return `${num}%`
    }

    return (
        <div className="container" style={{ paddingBottom: '80px' }}>
            <div className="hero" style={{ textAlign: 'center', marginBottom: '40px' }}>
                <h1 style={{ fontSize: '3rem', fontWeight: '800', lineHeight: '1.2' }}>
                    Success <span className="gradient-text" style={{ background: 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Stories</span>
                </h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '1.2rem', marginTop: '10px' }}>
                    Real-world evidence of AI implementation and its measurable business impact.
                </p>
            </div>

            {/* Industry Filter Bar */}
            {!loading && studies.length > 0 && (
                <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginBottom: '40px', flexWrap: 'wrap' }}>
                    {industries.map(ind => (
                        <button
                            key={ind}
                            onClick={() => setSelectedIndustry(ind)}
                            style={{
                                padding: '10px 20px',
                                borderRadius: '12px',
                                border: '1px solid rgba(255,255,255,0.08)',
                                background: selectedIndustry === ind ? 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)' : 'rgba(255,255,255,0.03)',
                                color: 'white',
                                cursor: 'pointer',
                                transition: 'all 0.3s ease',
                                fontWeight: '600',
                                boxShadow: selectedIndustry === ind ? '0 4px 12px rgba(168, 85, 247, 0.25)' : 'none'
                            }}
                        >
                            {ind}
                        </button>
                    ))}
                </div>
            )}

            {loading ? (
                <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>
                    <p style={{ fontSize: '1.2rem' }}>Loading case studies...</p>
                </div>
            ) : filteredStudies.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>
                    <p style={{ fontSize: '1.2rem' }}>No case studies found.</p>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
                    {filteredStudies.map(study => {
                        const isExpanded = !!expandedStudies[study.case_study_id]
                        
                        // Parse before/after metrics safely if they exist
                        let beforeMetrics = {}
                        let afterMetrics = {}
                        try {
                            beforeMetrics = typeof study.before_metrics === 'string' ? JSON.parse(study.before_metrics) : (study.before_metrics || {})
                        } catch(e) { console.error(e) }
                        try {
                            afterMetrics = typeof study.after_metrics === 'string' ? JSON.parse(study.after_metrics) : (study.after_metrics || {})
                        } catch(e) { console.error(e) }

                        // Calculations for Financial Impact
                        const totalExpenses = (
                            parseFloat(study.implementation_cost || 0) +
                            parseFloat(study.operating_cost || 0) +
                            parseFloat(study.training_cost || 0) +
                            parseFloat(study.integration_cost || 0) +
                            parseFloat(study.other_expense || 0)
                        )

                        const hasFinancialData = study.additional_revenue !== undefined || study.cost_savings !== undefined

                        return (
                            <div 
                                key={study.case_study_id} 
                                className="glass-card" 
                                style={{ 
                                    padding: '30px', 
                                    borderRadius: '24px', 
                                    border: '1px solid rgba(255,255,255,0.06)',
                                    background: 'rgba(255,255,255,0.02)',
                                    boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.2)',
                                    transition: 'all 0.3s ease',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '24px'
                                }}
                            >
                                {/* Header / Company Information */}
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '20px' }}>
                                    <div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                            <span style={{ 
                                                background: 'rgba(168, 85, 247, 0.1)', 
                                                color: '#c084fc', 
                                                padding: '6px 14px', 
                                                borderRadius: '10px', 
                                                fontSize: '12px', 
                                                fontWeight: '700',
                                                border: '1px solid rgba(168, 85, 247, 0.2)'
                                            }}>
                                                {study.industry_name || study.MAIN_CATEGORY || 'Other'}
                                            </span>
                                            {study.department && (
                                                <span style={{ 
                                                    background: 'rgba(99, 102, 241, 0.1)', 
                                                    color: '#818cf8', 
                                                    padding: '6px 14px', 
                                                    borderRadius: '10px', 
                                                    fontSize: '12px', 
                                                    fontWeight: '700',
                                                    border: '1px solid rgba(99, 102, 241, 0.2)'
                                                }}>
                                                    {study.department}
                                                </span>
                                            )}
                                            {study.business_size && (
                                                <span style={{ 
                                                    background: 'rgba(255,255,255,0.05)', 
                                                    color: 'rgba(255,255,255,0.7)', 
                                                    padding: '6px 14px', 
                                                    borderRadius: '10px', 
                                                    fontSize: '12px', 
                                                    fontWeight: '600'
                                                }}>
                                                    Size: {study.business_size}
                                                </span>
                                            )}
                                        </div>
                                        <h2 style={{ fontSize: '2rem', fontWeight: '800', marginTop: '12px', color: 'white', display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <Building2 size={28} style={{ color: '#a855f7' }} />
                                            {study.business_name}
                                        </h2>
                                    </div>
                                    <button 
                                        onClick={() => toggleExpand(study.case_study_id)}
                                        style={{
                                            background: 'rgba(255,255,255,0.04)',
                                            border: '1px solid rgba(255,255,255,0.08)',
                                            borderRadius: '12px',
                                            padding: '10px 18px',
                                            color: 'white',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '8px',
                                            fontWeight: '600',
                                            transition: 'all 0.2s ease'
                                        }}
                                    >
                                        {isExpanded ? (
                                            <>Collapse Details <ChevronUp size={16} /></>
                                        ) : (
                                            <>View Details <ChevronDown size={16} /></>
                                        )}
                                    </button>
                                </div>

                                {/* KPI Metrics Grid */}
                                <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '15px' }}>
                                    <div className="glass-card" style={{ padding: '16px', background: 'rgba(16, 185, 129, 0.03)', border: '1px solid rgba(16, 185, 129, 0.1)', borderRadius: '16px', textAlign: 'center' }}>
                                        <div style={{ color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                            <Coins size={14} /> Cost Savings
                                        </div>
                                        <div style={{ fontSize: '18px', fontWeight: '800', marginTop: '6px', color: 'white' }}>
                                            {formatCurrency(study.cost_savings)}
                                        </div>
                                    </div>
                                    
                                    <div className="glass-card" style={{ padding: '16px', background: 'rgba(99, 102, 241, 0.03)', border: '1px solid rgba(99, 102, 241, 0.1)', borderRadius: '16px', textAlign: 'center' }}>
                                        <div style={{ color: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                            <TrendingUp size={14} /> Add. Revenue
                                        </div>
                                        <div style={{ fontSize: '18px', fontWeight: '800', marginTop: '6px', color: 'white' }}>
                                            {formatCurrency(study.additional_revenue)}
                                        </div>
                                    </div>

                                    <div className="glass-card" style={{ padding: '16px', background: 'rgba(168, 85, 247, 0.03)', border: '1px solid rgba(168, 85, 247, 0.1)', borderRadius: '16px', textAlign: 'center' }}>
                                        <div style={{ color: '#c084fc', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                            <BarChart3 size={14} /> Net Impact
                                        </div>
                                        <div style={{ fontSize: '18px', fontWeight: '800', marginTop: '6px', color: 'white' }}>
                                            {formatCurrency(study.net_financial_impact)}
                                        </div>
                                    </div>

                                    <div className="glass-card" style={{ padding: '16px', background: 'rgba(245, 158, 11, 0.03)', border: '1px solid rgba(245, 158, 11, 0.1)', borderRadius: '16px', textAlign: 'center' }}>
                                        <div style={{ color: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                            <Award size={14} /> ROI
                                        </div>
                                        <div style={{ fontSize: '18px', fontWeight: '800', marginTop: '6px', color: 'white' }}>
                                            {formatPercent(study.roi_percentage)}
                                        </div>
                                    </div>

                                    <div className="glass-card" style={{ padding: '16px', background: 'rgba(59, 130, 246, 0.03)', border: '1px solid rgba(59, 130, 246, 0.1)', borderRadius: '16px', textAlign: 'center' }}>
                                        <div style={{ color: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                            <Cpu size={14} /> Automation
                                        </div>
                                        <div style={{ fontSize: '18px', fontWeight: '800', marginTop: '6px', color: 'white' }}>
                                            {formatPercent(study.automation_percentage)}
                                        </div>
                                    </div>

                                    <div className="glass-card" style={{ padding: '16px', background: 'rgba(20, 184, 166, 0.03)', border: '1px solid rgba(20, 184, 166, 0.1)', borderRadius: '16px', textAlign: 'center' }}>
                                        <div style={{ color: '#14b8a6', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                            <Zap size={14} /> Productivity
                                        </div>
                                        <div style={{ fontSize: '18px', fontWeight: '800', marginTop: '6px', color: 'white' }}>
                                            {afterMetrics.productivity_improvement || 'Not Available'}
                                        </div>
                                    </div>
                                </div>

                                {/* Deep-Dive Case Details */}
                                {isExpanded && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px', marginTop: '10px', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '24px' }}>
                                        
                                        {/* Challenge Section */}
                                        <div>
                                            <h3 style={{ fontSize: '1.25rem', fontWeight: '700', color: 'white', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <Target size={18} style={{ color: '#ef4444' }} /> The Challenge
                                            </h3>
                                            <div className="glass-card" style={{ padding: '20px', background: 'rgba(0,0,0,0.15)' }}>
                                                <p style={{ color: 'var(--text-main)', lineHeight: '1.6', fontSize: '15px' }}>
                                                    {study.challenge_description}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Before AI vs AI Solution vs After AI Grid */}
                                        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
                                            
                                            {/* Before AI */}
                                            <div className="glass-card" style={{ padding: '24px', background: 'rgba(239, 68, 68, 0.01)', border: '1px solid rgba(239, 68, 68, 0.08)' }}>
                                                <h4 style={{ color: '#f87171', fontWeight: '700', fontSize: '1.1rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <ShieldAlert size={16} /> Before AI (Current State)
                                                </h4>
                                                <ul style={{ display: 'flex', flexDirection: 'column', gap: '10px', listStyle: 'none', padding: 0, margin: 0, fontSize: '14px' }}>
                                                    <li><strong>Employees:</strong> {beforeMetrics.employees || 'Not Available'}</li>
                                                    <li><strong>Processing Capacity:</strong> {beforeMetrics.capacity || 'Not Available'}</li>
                                                    <li><strong>Manual Hours:</strong> {beforeMetrics.hours || 'Not Available'}</li>
                                                    <li><strong>Current Cost:</strong> {beforeMetrics.cost || 'Not Available'}</li>
                                                    <li><strong>Current Revenue:</strong> {beforeMetrics.revenue || 'Not Available'}</li>
                                                    <li><strong>Error/Defect Rate:</strong> {beforeMetrics.error_rate || 'Not Available'}</li>
                                                    {beforeMetrics.other_kpi && <li><strong>KPI/Other:</strong> {beforeMetrics.other_kpi}</li>}
                                                </ul>
                                            </div>

                                            {/* AI Solution */}
                                            <div className="glass-card" style={{ padding: '24px', background: 'rgba(99, 102, 241, 0.01)', border: '1px solid rgba(99, 102, 241, 0.08)' }}>
                                                <h4 style={{ color: '#818cf8', fontWeight: '700', fontSize: '1.1rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <Cpu size={16} /> AI Solution
                                                </h4>
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '14px' }}>
                                                    <div><strong>Solution:</strong> {study.solution_implemented}</div>
                                                    {study.implementation_period && <div><strong>Implementation Period:</strong> {study.implementation_period}</div>}
                                                    {study.human_involvement && (
                                                        <div style={{ marginTop: '8px', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '8px' }}>
                                                            <strong>Post-Automation Human Involvement:</strong>
                                                            <p style={{ color: 'var(--text-muted)', marginTop: '4px', lineHeight: '1.5' }}>{study.human_involvement}</p>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            {/* After AI */}
                                            <div className="glass-card" style={{ padding: '24px', background: 'rgba(16, 185, 129, 0.01)', border: '1px solid rgba(16, 185, 129, 0.08)' }}>
                                                <h4 style={{ color: '#34d399', fontWeight: '700', fontSize: '1.1rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <CheckCircle2 size={16} /> After AI (Measurable Results)
                                                </h4>
                                                <ul style={{ display: 'flex', flexDirection: 'column', gap: '10px', listStyle: 'none', padding: 0, margin: 0, fontSize: '14px' }}>
                                                    <li><strong>Workforce Affected:</strong> {afterMetrics.workforce_affected || 'Not Available'}</li>
                                                    <li><strong>Hours Saved:</strong> {afterMetrics.hours_saved || 'Not Available'}</li>
                                                    <li><strong>Automation Level:</strong> {formatPercent(study.automation_percentage)}</li>
                                                    <li><strong>Productivity Gain:</strong> {afterMetrics.productivity_improvement || 'Not Available'}</li>
                                                    <li><strong>Error Reduction:</strong> {afterMetrics.error_reduction || 'Not Available'}</li>
                                                    <li><strong>Cost Savings:</strong> {afterMetrics.cost_reduction || 'Not Available'}</li>
                                                    <li><strong>Capacity Improvement:</strong> {afterMetrics.capacity_improvement || 'Not Available'}</li>
                                                </ul>
                                            </div>

                                        </div>

                                        {/* Financial Impact Breakdown */}
                                        <div>
                                            <h3 style={{ fontSize: '1.25rem', fontWeight: '700', color: 'white', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <Coins size={18} style={{ color: '#f59e0b' }} /> Financial Impact Breakdown
                                            </h3>
                                            <div className="glass-card" style={{ padding: '24px', background: 'rgba(0,0,0,0.15)' }}>
                                                <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>
                                                    
                                                    {/* Revenue Section */}
                                                    <div>
                                                        <div style={{ fontWeight: '700', color: '#6366f1', marginBottom: '10px', fontSize: '13px', textTransform: 'uppercase', borderBottom: '1px solid rgba(99,102,241,0.2)', paddingBottom: '4px' }}>
                                                            Revenue Opportunity
                                                        </div>
                                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '6px' }}>
                                                            <span>Add. Revenue:</span>
                                                            <strong>{formatCurrency(study.additional_revenue)}</strong>
                                                        </div>
                                                    </div>

                                                    {/* Expenses/Investment Section */}
                                                    <div>
                                                        <div style={{ fontWeight: '700', color: '#ef4444', marginBottom: '10px', fontSize: '13px', textTransform: 'uppercase', borderBottom: '1px solid rgba(239,68,68,0.2)', paddingBottom: '4px' }}>
                                                            Expenses & Investments
                                                        </div>
                                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '14px' }}>
                                                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                                <span>AI Implementation:</span>
                                                                <span>{formatCurrency(study.implementation_cost)}</span>
                                                            </div>
                                                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                                <span>AI Operating/Subscription:</span>
                                                                <span>{formatCurrency(study.operating_cost)}</span>
                                                            </div>
                                                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                                <span>Training Cost:</span>
                                                                <span>{formatCurrency(study.training_cost)}</span>
                                                            </div>
                                                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                                <span>Integration Cost:</span>
                                                                <span>{formatCurrency(study.integration_cost)}</span>
                                                            </div>
                                                            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '6px' }}>
                                                                <strong>Total Additional Investment:</strong>
                                                                <strong>{formatCurrency(totalExpenses)}</strong>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Savings Section */}
                                                    <div>
                                                        <div style={{ fontWeight: '700', color: '#10b981', marginBottom: '10px', fontSize: '13px', textTransform: 'uppercase', borderBottom: '1px solid rgba(16,185,129,0.2)', paddingBottom: '4px' }}>
                                                            Savings Realized
                                                        </div>
                                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '6px' }}>
                                                            <span>Automation Savings:</span>
                                                            <strong>{formatCurrency(study.cost_savings)}</strong>
                                                        </div>
                                                    </div>

                                                </div>

                                                {/* Calculations and Net Summary Banner */}
                                                <div style={{ 
                                                    marginTop: '24px', 
                                                    padding: '16px 24px', 
                                                    background: 'rgba(255,255,255,0.02)', 
                                                    borderRadius: '16px', 
                                                    border: '1px solid rgba(255,255,255,0.05)',
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'center',
                                                    flexWrap: 'wrap',
                                                    gap: '16px'
                                                }}>
                                                    <div>
                                                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Calculation logic:</div>
                                                        <div style={{ fontSize: '13px', fontFamily: 'monospace', color: 'rgba(255,255,255,0.8)', marginTop: '4px' }}>
                                                            Net Impact = Add. Revenue ({formatCurrency(study.additional_revenue)}) + Savings ({formatCurrency(study.cost_savings)}) - Expenses ({formatCurrency(totalExpenses)})
                                                        </div>
                                                    </div>
                                                    <div style={{ textAlign: 'right' }}>
                                                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Net Financial Impact</div>
                                                        <div style={{ fontSize: '24px', fontWeight: '800', color: '#c084fc' }}>
                                                            {formatCurrency(study.net_financial_impact)}
                                                        </div>
                                                    </div>
                                                </div>

                                            </div>
                                        </div>

                                        {/* AI Insight Section */}
                                        {study.llm_insight && (
                                            <div>
                                                <h3 style={{ fontSize: '1.25rem', fontWeight: '700', color: 'white', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <Cpu size={18} style={{ color: '#a855f7' }} /> AI Architect Insight
                                                </h3>
                                                <div style={{ 
                                                    background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.05) 0%, rgba(99, 102, 241, 0.05) 100%)', 
                                                    padding: '24px', 
                                                    borderRadius: '16px', 
                                                    border: '1px solid rgba(168, 85, 247, 0.15)',
                                                    position: 'relative',
                                                    overflow: 'hidden'
                                                }}>
                                                    <p style={{ color: 'rgba(255,255,255,0.9)', lineHeight: '1.6', fontSize: '15px', position: 'relative', zIndex: 2 }}>
                                                        {study.llm_insight}
                                                    </p>
                                                    <Cpu size={80} style={{ position: 'absolute', right: '-10px', bottom: '-20px', opacity: 0.03, color: '#a855f7' }} />
                                                </div>
                                            </div>
                                        )}

                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}

export default CaseStudies
