import React, { useState, useEffect } from 'react'
import API_BASE_URL from '../config/api'

const CaseStudies = () => {
    const [studies, setStudies] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetch(`${API_BASE_URL}/api/case-studies`)
            .then(res => res.json())
            .then(data => {
                setStudies(data)
                setLoading(false)
            })
            .catch(err => console.error(err))
    }, [])

    return (
        <div className="container">
            <div className="hero">
                <h1>Success <span className="gradient-text">Stories</span></h1>
                <p>Real-world evidence of AI implementation and its measurable impact.</p>
            </div>
            {loading ? <p>Loading case studies...</p> : (
                <div className="grid" style={{ gridTemplateColumns: '1fr' }}>
                    {studies.map(study => (
                        <div key={study.case_study_id} className="glass-card stat-card" style={{ padding: '40px' }}>
                            <div className="stat-label">{study.business_name}</div>
                            <h2 style={{ margin: '10px 0' }}>The Challenge</h2>
                            <p style={{ color: 'var(--text-muted)', marginBottom: '30px' }}>{study.challenge_description}</p>

                            <h2 style={{ margin: '10px 0' }}>The Solution</h2>
                            <p style={{ color: 'var(--text-main)', marginBottom: '30px' }}>{study.solution_implemented}</p>

                            {study.llm_insight && (
                                <div style={{ background: 'rgba(99, 102, 241, 0.1)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(99, 102, 241, 0.2)' }}>
                                    <span style={{ fontWeight: 'bold', color: 'var(--primary)' }}>AI Insight: </span>
                                    {study.llm_insight}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

export default CaseStudies
