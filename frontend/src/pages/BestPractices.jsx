import React, { useState, useEffect } from 'react'
import { Brain, Star, Briefcase, Bot, Sparkles, Loader2, CheckCircle, TrendingUp } from 'lucide-react'
import API_BASE_URL from '../config/api.js'

const commonRoles = [
    { role_name: "Accountant" },
    { role_name: "HR Specialist" },
    { role_name: "Sales Representative" },
    { role_name: "Marketing Coordinator" },
    { role_name: "Digital Marketing" },
    { role_name: "Office Administrator" },
    { role_name: "IT Support Specialist" }
];

const parseInlineMarkdown = (text) => {
    const parts = text.split('**');
    return parts.map((part, index) => {
        if (index % 2 === 1) {
            return <strong key={index} style={{ color: 'var(--text-main)' }}>{part}</strong>;
        }
        return part;
    });
};

const renderMarkdown = (text) => {
    if (!text) return null;
    const lines = text.split('\n');
    let inList = false;
    let listItems = [];
    let inTable = false;
    let tableRows = [];
    const elements = [];

    const flushList = (key) => {
        if (listItems.length > 0) {
            elements.push(<ul key={`list-${key}`} style={{ paddingLeft: '20px', marginBottom: '15px' }}>{listItems}</ul>);
            listItems = [];
            inList = false;
        }
    };

    const flushTable = (key) => {
        if (tableRows.length > 0) {
            elements.push(
                <div key={`table-wrapper-${key}`} style={{ overflowX: 'auto', marginBottom: '20px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--glass-border)', borderRadius: '8px' }}>
                        <thead>
                            <tr style={{ borderBottom: '2px solid var(--glass-border)', background: 'rgba(255,255,255,0.05)' }}>
                                {tableRows[0].map((cell, idx) => (
                                    <th key={idx} style={{ padding: '12px 15px', textAlign: 'left', fontWeight: '600' }}>{cell}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {tableRows.slice(1).map((row, rowIdx) => (
                                <tr key={rowIdx} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                                    {row.map((cell, cellIdx) => (
                                        <td key={cellIdx} style={{ padding: '12px 15px', color: 'var(--text-muted)' }}>{cell}</td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            );
            tableRows = [];
            inTable = false;
        }
    };

    lines.forEach((line, i) => {
        const trimmed = line.trim();

        if (trimmed.startsWith('|')) {
            flushList(i);
            inTable = true;
            const cells = line.split('|').map(c => c.trim()).filter((c, idx, arr) => idx > 0 && idx < arr.length - 1);
            if (!cells.every(c => c.startsWith(':') || c.startsWith('-') || c.endsWith('-'))) {
                tableRows.push(cells);
            }
            return;
        } else {
            flushTable(i);
        }

        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
            inList = true;
            const content = trimmed.substring(2);
            listItems.push(<li key={`li-${i}`} style={{ color: 'var(--text-muted)', marginBottom: '8px', lineHeight: '1.5' }}>{parseInlineMarkdown(content)}</li>);
            return;
        } else {
            flushList(i);
        }

        if (trimmed === '---') {
            elements.push(<hr key={i} style={{ border: 'none', borderTop: '1px solid var(--glass-border)', margin: '25px 0' }} />);
            return;
        }

        if (trimmed.startsWith('# ')) {
            elements.push(<h1 key={i} style={{ fontSize: '26px', marginTop: '25px', marginBottom: '15px', color: 'var(--text-main)', borderBottom: '1px solid var(--glass-border)', paddingBottom: '10px' }}>{parseInlineMarkdown(trimmed.substring(2))}</h1>);
        } else if (trimmed.startsWith('## ')) {
            elements.push(<h2 key={i} style={{ fontSize: '20px', marginTop: '20px', marginBottom: '12px', color: 'var(--text-main)' }}>{parseInlineMarkdown(trimmed.substring(3))}</h2>);
        } else if (trimmed.startsWith('### ')) {
            elements.push(<h3 key={i} style={{ fontSize: '16px', marginTop: '15px', marginBottom: '10px', color: 'var(--text-main)', fontWeight: '600' }}>{parseInlineMarkdown(trimmed.substring(4))}</h3>);
        } else if (trimmed !== '') {
            elements.push(<p key={i} style={{ fontSize: '15px', lineHeight: '1.6', color: 'var(--text-muted)', marginBottom: '15px' }}>{parseInlineMarkdown(trimmed)}</p>);
        }
    });

    flushList(lines.length);
    flushTable(lines.length);

    return elements;
};

const BestPractices = () => {
    const [categories, setCategories] = useState([])
    const [selectedCategory, setSelectedCategory] = useState('')
    const [customCategory, setCustomCategory] = useState('')
    const [roles, setRoles] = useState([])
    const [selectedRole, setSelectedRole] = useState('')
    const [customRole, setCustomRole] = useState('')
    const [loading, setLoading] = useState(false)
    const [loadingMessage, setLoadingMessage] = useState('')
    const [result, setResult] = useState(null)
    const [error, setError] = useState('')
    const [automatedSteps, setAutomatedSteps] = useState({})
    const [deployingStep, setDeployingStep] = useState(null)
    const [dbLoading, setDbLoading] = useState(false)
    const [saveSuccess, setSaveSuccess] = useState('')

    // Revenue Opportunity states
    const [revenueAssumptions, setRevenueAssumptions] = useState(null)
    const [currentEmployees, setCurrentEmployees] = useState(2)
    const [recommendedEmployees, setRecommendedEmployees] = useState(5)
    const [selectedDept, setSelectedDept] = useState('Operations')
    const [localAssumptions, setLocalAssumptions] = useState({})

    // Configurable Expense & ROI states
    const [expenseOption, setExpenseOption] = useState('human') // 'human' | 'ai' | 'hybrid'
    const [monthlySalary, setMonthlySalary] = useState(30000)
    const [benefitsCost, setBenefitsCost] = useState(0)
    const [recruitmentCost, setRecruitmentCost] = useState(0)
    const [trainingCost, setTrainingCost] = useState(0)
    const [otherHumanCost, setOtherHumanCost] = useState(0)

    const [aiSubscription, setAiSubscription] = useState(2000)
    const [implementationCost, setImplementationCost] = useState(0)
    const [integrationCost, setIntegrationCost] = useState(0)
    const [infrastructureCost, setInfrastructureCost] = useState(0)
    const [maintenanceCost, setMaintenanceCost] = useState(0)
    const [otherAiCost, setOtherAiCost] = useState(0)

    const [hybridHumanCount, setHybridHumanCount] = useState(0)
    const [isHybridHumanCountUserSet, setIsHybridHumanCountUserSet] = useState(false)


    const handleAutomate = (stepName) => {
        setDeployingStep(stepName);
        setTimeout(() => {
            setAutomatedSteps(prev => ({ ...prev, [stepName]: true }));
            setDeployingStep(null);
        }, 1500);
    }

    const handleFieldChange = (index, field, value) => {
        setResult(prev => {
            if (!prev || !prev.sop_automations) return prev;
            const newSops = [...prev.sop_automations];
            newSops[index] = { ...newSops[index], [field]: value };
            return { ...prev, sop_automations: newSops };
        });
    };

    const handleAddSop = () => {
        setResult(prev => {
            const catName = customCategory.trim() || selectedCategory;
            const rName = customCategory.trim() ? customRole.trim() : (customRole.trim() || selectedRole);
            const base = prev || {
                role_name: rName,
                industry: catName,
                summary: 'Custom SOPs',
                detailed_report: '# Custom Job Role SOPs\n\nManually defined processes.',
                best_practices: []
            };
            const newSops = base.sop_automations ? [...base.sop_automations] : [];
            newSops.push({
                sop_step: "New SOP Task",
                human_process: "Human uses App to manually execute this step...",
                ai_process: "AI Agent automatically handles this step...",
                recommended_agent: "AI Agent",
                efficiency_gain: "80%"
            });
            return { ...base, sop_automations: newSops };
        });
    };

    const handleSaveSops = async () => {
        setSaveSuccess('');
        setError('');
        const catName = customCategory.trim() || selectedCategory;
        const rName = customCategory.trim() ? customRole.trim() : (customRole.trim() || selectedRole);

        if (!catName || !rName || !result?.sop_automations) {
            setError("No data to save.");
            return;
        }

        try {
            const res = await fetch(`${API_BASE_URL}/api/sops/save`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    categoryName: catName,
                    roleName: rName,
                    sops: result.sop_automations
                })
            });
            if (res.ok) {
                setSaveSuccess("SOPs successfully saved to the database!");
                setTimeout(() => setSaveSuccess(''), 4000);
            } else {
                throw new Error("Failed to save SOPs to database.");
            }
        } catch (err) {
            console.error(err);
            setError(err.message || "Failed to save SOPs.");
        }
    };

    const loadingMessages = [
        "Analyzing job role processes...",
        "Identifying daily operational inefficiencies...",
        "Evaluating manual vs automated tasks...",
        "Designing specific role KPIs...",
        "Structuring standard operating procedures (SOPs)...",
        "Compiling digital transformation guidelines..."
    ]

    // Fetch categories and assumptions on mount
    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const res = await fetch(`${API_BASE_URL}/api/categories`);
                if (res.ok) {
                    const data = await res.json();
                    setCategories(data);
                    if (data.length > 0) {
                        const firstCatName = `${data[0].MAIN_CATEGORY} - ${data[0].SUB_CATEGORY}`;
                        setSelectedCategory(firstCatName);
                    }
                }
            } catch (err) {
                console.error("Failed to fetch categories", err);
            }
        };

        const fetchAssumptions = async () => {
            try {
                const res = await fetch(`${API_BASE_URL}/api/admin/revenue-assumptions`);
                if (res.ok) {
                    const data = await res.json();
                    setRevenueAssumptions(data);
                }
            } catch (err) {
                console.error("Failed to fetch revenue assumptions", err);
            }
        };

        fetchCategories();
        fetchAssumptions();
    }, [])

    // Sync department and local assumptions when result or base assumptions change
    useEffect(() => {
        if (result) {
            const dept = result.department || 'Operations';
            setSelectedDept(dept);
            if (revenueAssumptions && revenueAssumptions[dept]) {
                setLocalAssumptions({ ...revenueAssumptions[dept] });
            }
            if (result.average_monthly_salary_inr) {
                setMonthlySalary(result.average_monthly_salary_inr);
            }
        }
    }, [result, revenueAssumptions])

    // Sync hybrid human count with workforce gap
    const gap = Math.max(0, recommendedEmployees - currentEmployees);
    useEffect(() => {
        if (!isHybridHumanCountUserSet) {
            setHybridHumanCount(Math.floor(gap / 2));
        } else if (hybridHumanCount > gap) {
            setHybridHumanCount(gap);
        }
    }, [gap, isHybridHumanCountUserSet, hybridHumanCount])


    const handleDeptChange = (dept) => {
        setSelectedDept(dept);
        if (revenueAssumptions && revenueAssumptions[dept]) {
            setLocalAssumptions({ ...revenueAssumptions[dept] });
        }
    }

    // Fetch roles when category changes
    useEffect(() => {
        const fetchRoles = async () => {
            if (!selectedCategory || customCategory) {
                setRoles([]);
                setSelectedRole(commonRoles[0].role_name);
                return;
            }

            const cat = categories.find(c => `${c.MAIN_CATEGORY} - ${c.SUB_CATEGORY}` === selectedCategory);
            if (!cat) return;

            try {
                const res = await fetch(`${API_BASE_URL}/api/categories/${cat.ID}/job-roles`);
                if (res.ok) {
                    const data = await res.json();
                    setRoles(data);
                    if (data.length > 0) {
                        setSelectedRole(data[0].role_name);
                    } else {
                        setSelectedRole(commonRoles[0].role_name);
                    }
                }
            } catch (err) {
                console.error("Failed to fetch roles", err);
            }
        };
        fetchRoles();
    }, [selectedCategory, categories, customCategory])

    // Fetch existing SOPs from database on category/role selection change
    useEffect(() => {
        const catName = customCategory.trim() || selectedCategory;
        const rName = customCategory.trim() ? customRole.trim() : (customRole.trim() || selectedRole);
        
        const fetchSops = async () => {
            if (!catName || !rName) return;
            try {
                const res = await fetch(`${API_BASE_URL}/api/sops?categoryName=${encodeURIComponent(catName)}&roleName=${encodeURIComponent(rName)}`);
                if (res.ok) {
                    const data = await res.json();
                    if (data && data.length > 0) {
                        setResult(prev => {
                            const base = prev || {
                                role_name: rName,
                                industry: catName,
                                summary: `Loaded ${data.length} saved SOP tasks from the database. Click "Generate Best Practices" to generate the full strategy document.`,
                                detailed_report: `# Saved Job Role SOPs: ${rName} (${catName})\n\nOperational guidelines are loaded from the database below. You can edit them and click "Save Changes to Database", or run the AI generator to create a new blueprint.`,
                                best_practices: []
                            };
                            return { ...base, sop_automations: data };
                        });
                    }
                }
            } catch (err) {
                console.error("Failed to load SOPs from DB", err);
            }
        };
        
        setResult(null);
        fetchSops();
    }, [selectedCategory, selectedRole, customCategory, customRole]);

    useEffect(() => {
        let interval;
        if (loading) {
            let idx = 0;
            setLoadingMessage(loadingMessages[0]);
            interval = setInterval(() => {
                idx = (idx + 1) % loadingMessages.length;
                setLoadingMessage(loadingMessages[idx]);
            }, 2500);
        }
        return () => clearInterval(interval);
    }, [loading])

    const handleGenerate = async () => {
        setError('')
        setResult(null)
        setLoading(true)

        const categoryName = customCategory.trim() || selectedCategory;
        const roleName = customCategory.trim() ? customRole.trim() : (customRole.trim() || selectedRole);

        if (!categoryName) {
            setError("Please select or enter an industry category.");
            setLoading(false);
            return;
        }

        if (!roleName) {
            setError("Please select or enter a job role.");
            setLoading(false);
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/api/best-practices`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ categoryName, roleName })
            });

            if (!response.ok) {
                throw new Error("Failed to generate report from server.");
            }

            const data = await response.json();
            setResult(data);
        } catch (err) {
            console.error(err);
            setError(err.message || "An unexpected error occurred. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    const getImpactColor = (impact) => {
        const clean = impact ? impact.toLowerCase() : '';
        if (clean.includes('high')) return 'linear-gradient(135deg, #ec4899, #f43f5e)';
        if (clean.includes('medium')) return 'linear-gradient(135deg, #a855f7, #6366f1)';
        return 'linear-gradient(135deg, #3b82f6, #06b6d4)';
    }

    return (
        <div className="container" style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 20px' }}>
            <div className="hero" style={{ textAlign: 'center', marginBottom: '50px' }}>
                <h1 style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '15px' }}>
                    <Sparkles className="gradient-text" size={40} />
                    Role <span className="gradient-text">Best Practices</span> Generator
                </h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '18px', maxWidth: '700px', margin: '10px auto 0' }}>
                    Select an industry and job role to generate standard operating procedures, routine best practices, KPIs, and automation plans.
                </p>
            </div>

            {/* Config Card */}
            <div className="glass-card" style={{ padding: '30px', marginBottom: '40px', background: 'rgba(30, 41, 59, 0.4)' }}>
                {/* Category selectors */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px', marginBottom: '25px' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '10px', fontWeight: '600', color: 'var(--text-main)' }}>Select Industry Category</label>
                        <select 
                            value={selectedCategory} 
                            onChange={(e) => {
                                setSelectedCategory(e.target.value);
                                setCustomCategory('');
                            }}
                            style={{
                                width: '100%',
                                padding: '12px 15px',
                                borderRadius: '10px',
                                background: '#1e293b',
                                border: '1px solid var(--glass-border)',
                                color: 'var(--text-main)',
                                fontSize: '16px',
                                outline: 'none'
                            }}
                        >
                            {categories.map((c) => (
                                <option key={c.ID} value={`${c.MAIN_CATEGORY} - ${c.SUB_CATEGORY}`}>
                                    {c.MAIN_CATEGORY} - {c.SUB_CATEGORY}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label style={{ display: 'block', marginBottom: '10px', fontWeight: '600', color: 'var(--text-main)' }}>Or Enter Custom Industry</label>
                        <input 
                            type="text" 
                            placeholder="e.g., Solar Installation, Craft Brewery, SaaS Startup..." 
                            value={customCategory}
                            onChange={(e) => setCustomCategory(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '12px 15px',
                                borderRadius: '10px',
                                background: '#1e293b',
                                border: '1px solid var(--glass-border)',
                                color: 'var(--text-main)',
                                fontSize: '16px',
                                outline: 'none',
                                boxSizing: 'border-box'
                            }}
                        />
                    </div>
                </div>

                {/* Role selectors */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px', marginBottom: '25px' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '10px', fontWeight: '600', color: 'var(--text-main)' }}>Select Job Role</label>
                        <select 
                            value={selectedRole} 
                            onChange={(e) => {
                                setSelectedRole(e.target.value);
                                setCustomRole('');
                            }}
                            disabled={!!customCategory}
                            style={{
                                width: '100%',
                                padding: '12px 15px',
                                borderRadius: '10px',
                                background: '#1e293b',
                                border: '1px solid var(--glass-border)',
                                color: 'var(--text-main)',
                                fontSize: '16px',
                                outline: 'none',
                                opacity: (!!customCategory) ? 0.5 : 1
                            }}
                        >
                            {roles.length > 0 && (
                                <optgroup label="Industry-Specific Roles">
                                    {roles.map((r, idx) => (
                                        <option key={idx} value={r.role_name}>
                                            {r.role_name}
                                        </option>
                                    ))}
                                </optgroup>
                            )}
                            <optgroup label="Common Cross-Industry Roles">
                                {commonRoles.map((r, idx) => (
                                    <option key={`common-${idx}`} value={r.role_name}>
                                        {r.role_name}
                                    </option>
                                ))}
                            </optgroup>
                        </select>
                    </div>

                    <div>
                        <label style={{ display: 'block', marginBottom: '10px', fontWeight: '600', color: 'var(--text-main)' }}>Or Enter Custom Job Role</label>
                        <input 
                            type="text" 
                            placeholder="e.g., Lead QA Engineer, Delivery Manager..." 
                            value={customRole}
                            onChange={(e) => setCustomRole(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '12px 15px',
                                borderRadius: '10px',
                                background: '#1e293b',
                                border: '1px solid var(--glass-border)',
                                color: 'var(--text-main)',
                                fontSize: '16px',
                                outline: 'none',
                                boxSizing: 'border-box'
                            }}
                        />
                    </div>
                </div>

                <div style={{ textAlign: 'center' }}>
                    <button 
                        onClick={handleGenerate} 
                        disabled={loading}
                        className="btn-primary"
                        style={{
                            padding: '14px 40px',
                            fontSize: '16px',
                            fontWeight: '600',
                            borderRadius: '12px',
                            background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
                            border: 'none',
                            color: '#fff',
                            cursor: 'pointer',
                            transition: 'opacity 0.2s, transform 0.2s',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '10px',
                            boxShadow: '0 4px 15px rgba(99, 102, 241, 0.4)'
                        }}
                    >
                        {loading ? (
                            <>
                                <Loader2 className="animate-spin" size={20} />
                                Analyzing Niche...
                            </>
                        ) : (
                            <>
                                <Brain size={20} />
                                Generate Best Practices
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Error Message */}
            {error && (
                <div className="glass-card" style={{ padding: '20px', borderColor: '#f43f5e', background: 'rgba(244, 63, 94, 0.1)', color: '#f43f5e', textAlign: 'center', marginBottom: '30px' }}>
                    {error}
                </div>
            )}

            {/* Loading State */}
            {loading && (
                <div style={{ textAlign: 'center', padding: '60px 20px' }}>
                    <Loader2 className="animate-spin" size={60} style={{ color: 'var(--primary)', margin: '0 auto 20px' }} />
                    <h3 style={{ color: 'var(--text-main)', fontSize: '20px', fontWeight: '500' }}>{loadingMessage}</h3>
                    <p style={{ color: 'var(--text-muted)' }}>This can take a few seconds as the AI runs diagnostic audits.</p>
                </div>
            )}

            {/* Results Output */}
            {result && !loading && (
                <div>
                    {/* Header Summary */}
                    <div className="glass-card" style={{ padding: '35px', marginBottom: '40px', borderLeft: '5px solid var(--primary)' }}>
                        <h2 style={{ fontSize: '28px', marginBottom: '15px', color: 'var(--text-main)' }}>
                            Best Practices for {result.role_name || 'Selected Role'}
                        </h2>
                        <h3 style={{ fontSize: '16px', color: 'var(--primary)', marginBottom: '15px', fontWeight: '500' }}>
                            Industry Sector: {result.industry}
                        </h3>
                        <p style={{ fontSize: '16px', lineHeight: '1.6', color: 'var(--text-muted)', margin: 0 }}>
                            {result.summary}
                        </p>
                    </div>

                    {/* Detailed Strategy Report */}
                    {result.detailed_report && (
                        <div className="glass-card" style={{ padding: '35px', marginBottom: '40px', background: 'rgba(30, 41, 59, 0.25)', borderLeft: '5px solid var(--secondary)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '25px', borderBottom: '1px solid var(--glass-border)', paddingBottom: '15px' }}>
                                <Sparkles color="var(--secondary)" size={24} />
                                <h2 style={{ fontSize: '22px', margin: 0, color: 'var(--text-main)' }}>Detailed Job Role SOP Blueprint</h2>
                            </div>
                            <div className="markdown-body" style={{ textAlign: 'left' }}>
                                {renderMarkdown(result.detailed_report)}
                            </div>
                        </div>
                    )}

                    {/* SOP Automation Section: Human + App vs AI Agent */}
                    {result.sop_automations && result.sop_automations.length > 0 && (
                        <div style={{ marginBottom: '40px' }}>
                            <h2 style={{ fontSize: '24px', marginBottom: '25px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <Bot color="var(--primary)" size={24} />
                                SOP Task Automation Blueprint (Human vs AI Agent)
                            </h2>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '25px' }}>
                                {result.sop_automations.map((sop, i) => (
                                    <div key={i} className="glass-card" style={{ padding: '30px', borderLeft: '5px solid var(--primary)', background: 'rgba(30, 41, 59, 0.3)' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <span style={{ fontWeight: '600', color: 'var(--text-muted)' }}>Task:</span>
                                                <input 
                                                    type="text" 
                                                    value={sop.sop_step || ''} 
                                                    onChange={(e) => handleFieldChange(i, 'sop_step', e.target.value)}
                                                    style={{
                                                        background: 'transparent',
                                                        border: 'none',
                                                        borderBottom: '1px dashed var(--glass-border)',
                                                        color: 'var(--text-main)',
                                                        fontSize: '18px',
                                                        fontWeight: '600',
                                                        outline: 'none',
                                                        width: '280px'
                                                    }}
                                                />
                                            </div>
                                            <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Gain:</span>
                                                    <input 
                                                        type="text" 
                                                        value={sop.efficiency_gain || ''} 
                                                        onChange={(e) => handleFieldChange(i, 'efficiency_gain', e.target.value)}
                                                        style={{
                                                            background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
                                                            border: 'none',
                                                            borderRadius: '12px',
                                                            color: '#fff',
                                                            fontSize: '12px',
                                                            padding: '4px 10px',
                                                            width: '60px',
                                                            fontWeight: '600',
                                                            textAlign: 'center',
                                                            outline: 'none'
                                                        }}
                                                    />
                                                </div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Agent:</span>
                                                    <input 
                                                        type="text" 
                                                        value={sop.recommended_agent || ''} 
                                                        onChange={(e) => handleFieldChange(i, 'recommended_agent', e.target.value)}
                                                        style={{
                                                            background: 'rgba(255,255,255,0.05)',
                                                            border: '1px solid var(--glass-border)',
                                                            borderRadius: '12px',
                                                            color: 'var(--text-main)',
                                                            fontSize: '12px',
                                                            padding: '4px 12px',
                                                            width: '120px',
                                                            outline: 'none'
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '30px', marginBottom: '25px' }}>
                                            {/* Human + App side */}
                                            <div style={{ background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.2)', padding: '20px', borderRadius: '12px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#ef4444', fontWeight: '600', marginBottom: '10px', fontSize: '14px' }}>
                                                    <Briefcase size={16} />
                                                    Current Human + App Workflow
                                                </div>
                                                <textarea
                                                    value={sop.human_process || ''}
                                                    onChange={(e) => handleFieldChange(i, 'human_process', e.target.value)}
                                                    rows={4}
                                                    style={{
                                                        width: '100%',
                                                        background: 'rgba(0,0,0,0.2)',
                                                        border: '1px solid var(--glass-border)',
                                                        borderRadius: '8px',
                                                        color: 'var(--text-muted)',
                                                        padding: '10px',
                                                        fontSize: '14px',
                                                        outline: 'none',
                                                        resize: 'vertical',
                                                        lineHeight: '1.5',
                                                        boxSizing: 'border-box'
                                                    }}
                                                />
                                            </div>

                                            {/* AI Agent side */}
                                            <div style={{ background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.2)', padding: '20px', borderRadius: '12px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#10b981', fontWeight: '600', marginBottom: '10px', fontSize: '14px' }}>
                                                    <Bot size={16} />
                                                    Autonomous AI Agent Workflow
                                                </div>
                                                <textarea
                                                    value={sop.ai_process || ''}
                                                    onChange={(e) => handleFieldChange(i, 'ai_process', e.target.value)}
                                                    rows={4}
                                                    style={{
                                                        width: '100%',
                                                        background: 'rgba(0,0,0,0.2)',
                                                        border: '1px solid var(--glass-border)',
                                                        borderRadius: '8px',
                                                        color: 'var(--text-muted)',
                                                        padding: '10px',
                                                        fontSize: '14px',
                                                        outline: 'none',
                                                        resize: 'vertical',
                                                        lineHeight: '1.5',
                                                        boxSizing: 'border-box'
                                                    }}
                                                />
                                            </div>
                                        </div>

                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <button
                                                onClick={() => {
                                                    setResult(prev => {
                                                        const newSops = prev.sop_automations.filter((_, idx) => idx !== i);
                                                        return { ...prev, sop_automations: newSops };
                                                    });
                                                }}
                                                style={{
                                                    background: 'none',
                                                    border: 'none',
                                                    color: '#f43f5e',
                                                    cursor: 'pointer',
                                                    fontSize: '13px',
                                                    fontWeight: '600'
                                                }}
                                            >
                                                Remove SOP Task
                                            </button>

                                            {automatedSteps[sop.sop_step] ? (
                                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '10px 20px', borderRadius: '10px', fontWeight: '600', fontSize: '14px' }}>
                                                    <CheckCircle size={16} />
                                                    AI Agent Active & Deployed
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => handleAutomate(sop.sop_step)}
                                                    disabled={deployingStep === sop.sop_step}
                                                    style={{
                                                        padding: '10px 20px',
                                                        fontSize: '14px',
                                                        fontWeight: '600',
                                                        borderRadius: '10px',
                                                        background: deployingStep === sop.sop_step ? '#1e293b' : 'linear-gradient(135deg, #10b981, #059669)',
                                                        border: 'none',
                                                        color: '#fff',
                                                        cursor: deployingStep === sop.sop_step ? 'not-allowed' : 'pointer',
                                                        transition: 'transform 0.2s',
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '8px',
                                                        boxShadow: '0 4px 10px rgba(16, 185, 129, 0.2)'
                                                    }}
                                                    onMouseEnter={(e) => { if (deployingStep !== sop.sop_step) e.target.style.transform = 'translateY(-2px)' }}
                                                    onMouseLeave={(e) => { if (deployingStep !== sop.sop_step) e.target.style.transform = 'translateY(0)' }}
                                                >
                                                    {deployingStep === sop.sop_step ? (
                                                        <>
                                                            <Loader2 className="animate-spin" size={16} />
                                                            Deploying Agent...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Bot size={16} />
                                                            Automate Task with AI Agent
                                                        </>
                                                    )}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Database action buttons */}
                            <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginTop: '30px' }}>
                                <button
                                    onClick={handleAddSop}
                                    style={{
                                        padding: '12px 25px',
                                        background: 'rgba(255,255,255,0.05)',
                                        border: '1px dashed var(--glass-border)',
                                        borderRadius: '10px',
                                        color: 'var(--text-main)',
                                        fontWeight: '600',
                                        cursor: 'pointer'
                                    }}
                                >
                                    + Add Custom SOP Task
                                </button>
                                <button
                                    onClick={handleSaveSops}
                                    style={{
                                        padding: '12px 25px',
                                        background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
                                        border: 'none',
                                        borderRadius: '10px',
                                        color: '#fff',
                                        fontWeight: '600',
                                        cursor: 'pointer',
                                        boxShadow: '0 4px 15px rgba(99, 102, 241, 0.3)'
                                    }}
                                >
                                    Save SOPs to Database
                                </button>
                            </div>

                            {saveSuccess && (
                                <div style={{ color: '#10b981', textAlign: 'center', marginTop: '15px', fontWeight: '600' }}>
                                    {saveSuccess}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Revenue Opportunity Calculator Card */}
                    <div className="glass-card" style={{ padding: '35px', marginBottom: '40px', background: 'rgba(30, 41, 59, 0.4)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '25px', borderBottom: '1px solid var(--glass-border)', paddingBottom: '15px' }}>
                            <TrendingUp color="var(--primary)" size={24} />
                            <h2 style={{ fontSize: '22px', margin: 0, color: 'var(--text-main)' }}>Revenue Opportunity & ROI Calculator</h2>
                        </div>

                        {/* Config Row */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '14px' }}>Department / Function</label>
                                <select
                                    value={selectedDept}
                                    onChange={(e) => handleDeptChange(e.target.value)}
                                    style={{
                                        width: '100%',
                                        padding: '10px',
                                        borderRadius: '8px',
                                        background: '#1e293b',
                                        border: '1px solid var(--glass-border)',
                                        color: 'var(--text-main)',
                                        outline: 'none'
                                    }}
                                >
                                    <option value="Sales">Sales</option>
                                    <option value="Marketing">Marketing</option>
                                    <option value="Operations">Operations</option>
                                    <option value="Customer Support">Customer Support</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '14px' }}>Current Employees</label>
                                <input
                                    type="number"
                                    min="0"
                                    value={currentEmployees}
                                    onChange={(e) => setCurrentEmployees(Math.max(0, parseInt(e.target.value) || 0))}
                                    style={{
                                        width: '100%',
                                        padding: '10px',
                                        borderRadius: '8px',
                                        background: '#1e293b',
                                        border: '1px solid var(--glass-border)',
                                        color: 'var(--text-main)',
                                        outline: 'none',
                                        boxSizing: 'border-box'
                                    }}
                                />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '14px' }}>Recommended Employees</label>
                                <input
                                    type="number"
                                    min="0"
                                    value={recommendedEmployees}
                                    onChange={(e) => setRecommendedEmployees(Math.max(0, parseInt(e.target.value) || 0))}
                                    style={{
                                        width: '100%',
                                        padding: '10px',
                                        borderRadius: '8px',
                                        background: '#1e293b',
                                        border: '1px solid var(--glass-border)',
                                        color: 'var(--text-main)',
                                        outline: 'none',
                                        boxSizing: 'border-box'
                                    }}
                                />
                            </div>
                        </div>

                        {/* Dynamic Assumption Inputs for simulation */}
                        {localAssumptions && Object.keys(localAssumptions).length > 0 && (
                            <div className="glass-card" style={{ padding: '20px', marginBottom: '30px', background: 'rgba(255,255,255,0.02)' }}>
                                <h4 style={{ margin: '0 0 15px 0', fontSize: '15px', color: 'var(--primary)' }}>Revenue Drivers & Assumptions (Simulate below)</h4>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '15px' }}>
                                    {selectedDept === 'Sales' && (
                                        <div>
                                            <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>Revenue per Employee (₹/year)</label>
                                            <input
                                                type="number"
                                                className="glass-card"
                                                style={{ width: '100%', padding: '8px', background: 'var(--bg-dark)', color: 'white', boxSizing: 'border-box' }}
                                                value={localAssumptions.revenue_per_employee || 0}
                                                onChange={e => setLocalAssumptions({ ...localAssumptions, revenue_per_employee: parseFloat(e.target.value) || 0 })}
                                            />
                                        </div>
                                    )}
                                    {selectedDept === 'Marketing' && (
                                        <>
                                            <div>
                                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>Leads/Employee/year</label>
                                                <input
                                                    type="number"
                                                    className="glass-card"
                                                    style={{ width: '100%', padding: '8px', background: 'var(--bg-dark)', color: 'white', boxSizing: 'border-box' }}
                                                    value={localAssumptions.leads_per_employee || 0}
                                                    onChange={e => setLocalAssumptions({ ...localAssumptions, leads_per_employee: parseFloat(e.target.value) || 0 })}
                                                />
                                            </div>
                                            <div>
                                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>Conversion Rate</label>
                                                <input
                                                    type="number"
                                                    step="0.01"
                                                    className="glass-card"
                                                    style={{ width: '100%', padding: '8px', background: 'var(--bg-dark)', color: 'white', boxSizing: 'border-box' }}
                                                    value={localAssumptions.conversion_rate || 0}
                                                    onChange={e => setLocalAssumptions({ ...localAssumptions, conversion_rate: parseFloat(e.target.value) || 0 })}
                                                />
                                            </div>
                                            <div>
                                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>Avg Customer Value (₹)</label>
                                                <input
                                                    type="number"
                                                    className="glass-card"
                                                    style={{ width: '100%', padding: '8px', background: 'var(--bg-dark)', color: 'white', boxSizing: 'border-box' }}
                                                    value={localAssumptions.average_customer_value || 0}
                                                    onChange={e => setLocalAssumptions({ ...localAssumptions, average_customer_value: parseFloat(e.target.value) || 0 })}
                                                />
                                            </div>
                                        </>
                                    )}
                                    {selectedDept === 'Operations' && (
                                        <>
                                            <div>
                                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>Capacity/Employee/year</label>
                                                <input
                                                    type="number"
                                                    className="glass-card"
                                                    style={{ width: '100%', padding: '8px', background: 'var(--bg-dark)', color: 'white', boxSizing: 'border-box' }}
                                                    value={localAssumptions.capacity_per_employee || 0}
                                                    onChange={e => setLocalAssumptions({ ...localAssumptions, capacity_per_employee: parseFloat(e.target.value) || 0 })}
                                                />
                                            </div>
                                            <div>
                                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>Utilization Rate</label>
                                                <input
                                                    type="number"
                                                    step="0.01"
                                                    className="glass-card"
                                                    style={{ width: '100%', padding: '8px', background: 'var(--bg-dark)', color: 'white', boxSizing: 'border-box' }}
                                                    value={localAssumptions.utilization_rate || 0}
                                                    onChange={e => setLocalAssumptions({ ...localAssumptions, utilization_rate: parseFloat(e.target.value) || 0 })}
                                                />
                                            </div>
                                            <div>
                                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>Avg Rev per Unit (₹)</label>
                                                <input
                                                    type="number"
                                                    className="glass-card"
                                                    style={{ width: '100%', padding: '8px', background: 'var(--bg-dark)', color: 'white', boxSizing: 'border-box' }}
                                                    value={localAssumptions.average_revenue_per_unit || 0}
                                                    onChange={e => setLocalAssumptions({ ...localAssumptions, average_revenue_per_unit: parseFloat(e.target.value) || 0 })}
                                                />
                                            </div>
                                        </>
                                    )}
                                    {selectedDept === 'Customer Support' && (
                                        <>
                                            <div>
                                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>Cust Retained/Emp/year</label>
                                                <input
                                                    type="number"
                                                    className="glass-card"
                                                    style={{ width: '100%', padding: '8px', background: 'var(--bg-dark)', color: 'white', boxSizing: 'border-box' }}
                                                    value={localAssumptions.customers_retained_per_employee || 0}
                                                    onChange={e => setLocalAssumptions({ ...localAssumptions, customers_retained_per_employee: parseFloat(e.target.value) || 0 })}
                                                />
                                            </div>
                                            <div>
                                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>Avg Customer Value (₹)</label>
                                                <input
                                                    type="number"
                                                    className="glass-card"
                                                    style={{ width: '100%', padding: '8px', background: 'var(--bg-dark)', color: 'white', boxSizing: 'border-box' }}
                                                    value={localAssumptions.average_customer_value || 0}
                                                    onChange={e => setLocalAssumptions({ ...localAssumptions, average_customer_value: parseFloat(e.target.value) || 0 })}
                                                />
                                            </div>
                                        </>
                                    )}
                                    {selectedDept === 'Other' && (
                                        <div>
                                            <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>Revenue Driver Multiplier (₹/year)</label>
                                            <input
                                                type="number"
                                                className="glass-card"
                                                style={{ width: '100%', padding: '8px', background: 'var(--bg-dark)', color: 'white', boxSizing: 'border-box' }}
                                                value={localAssumptions.revenue_driver_multiplier || 0}
                                                onChange={e => setLocalAssumptions({ ...localAssumptions, revenue_driver_multiplier: parseFloat(e.target.value) || 0 })}
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Expense & Investment Inputs Configuration */}
                        {(() => {
                            const gap = Math.max(0, recommendedEmployees - currentEmployees);
                            return (
                                <div className="glass-card" style={{ padding: '25px', marginBottom: '30px', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--glass-border)' }}>
                                    <h4 style={{ margin: '0 0 15px 0', fontSize: '15px', color: 'var(--secondary)', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 'bold' }}>
                                        <Briefcase size={18} /> Configure Additional Expense / Investment Options
                                    </h4>
                                    
                                    {/* Option Tabs */}
                                    <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', borderBottom: '1px solid var(--glass-border)', paddingBottom: '15px', flexWrap: 'wrap' }}>
                                        <button
                                            onClick={() => setExpenseOption('human')}
                                            style={{
                                                padding: '10px 20px',
                                                borderRadius: '8px',
                                                border: 'none',
                                                background: expenseOption === 'human' ? 'linear-gradient(135deg, var(--primary), var(--secondary))' : 'rgba(255,255,255,0.05)',
                                                color: '#fff',
                                                fontWeight: '600',
                                                cursor: 'pointer',
                                                transition: 'background 0.2s'
                                            }}
                                        >
                                            Option A: Human Hiring
                                        </button>
                                        <button
                                            onClick={() => setExpenseOption('ai')}
                                            style={{
                                                padding: '10px 20px',
                                                borderRadius: '8px',
                                                border: 'none',
                                                background: expenseOption === 'ai' ? 'linear-gradient(135deg, var(--primary), var(--secondary))' : 'rgba(255,255,255,0.05)',
                                                color: '#fff',
                                                fontWeight: '600',
                                                cursor: 'pointer',
                                                transition: 'background 0.2s'
                                            }}
                                        >
                                            Option B: AI / Automation
                                        </button>
                                        <button
                                            onClick={() => setExpenseOption('hybrid')}
                                            style={{
                                                padding: '10px 20px',
                                                borderRadius: '8px',
                                                border: 'none',
                                                background: expenseOption === 'hybrid' ? 'linear-gradient(135deg, var(--primary), var(--secondary))' : 'rgba(255,255,255,0.05)',
                                                color: '#fff',
                                                fontWeight: '600',
                                                cursor: 'pointer',
                                                transition: 'background 0.2s'
                                            }}
                                        >
                                            Option C: Hybrid (Human + AI)
                                        </button>
                                    </div>

                                    {/* Inputs Form */}
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
                                        {/* Hybrid Selector */}
                                        {expenseOption === 'hybrid' && (
                                            <div style={{ gridColumn: '1 / -1', background: 'rgba(0,0,0,0.2)', padding: '15px', borderRadius: '8px', border: '1px solid var(--glass-border)', marginBottom: '10px' }}>
                                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '14px', color: 'var(--text-main)' }}>
                                                    Hybrid Mix: Number of Human Employees (Workforce Gap is {gap})
                                                </label>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '15px', flexWrap: 'wrap' }}>
                                                    <input
                                                        type="range"
                                                        min="0"
                                                        max={gap}
                                                        value={hybridHumanCount}
                                                        onChange={(e) => {
                                                            setHybridHumanCount(parseInt(e.target.value) || 0);
                                                            setIsHybridHumanCountUserSet(true);
                                                        }}
                                                        style={{ flex: 1, accentColor: 'var(--primary)', minWidth: '150px' }}
                                                    />
                                                    <span style={{ fontSize: '15px', fontWeight: 'bold', color: 'var(--text-main)', minWidth: '180px' }}>
                                                        {hybridHumanCount} Humans + {Math.max(0, gap - hybridHumanCount)} AI Agents
                                                    </span>
                                                </div>
                                            </div>
                                        )}

                                        {/* Human Expenses Fields */}
                                        {(expenseOption === 'human' || expenseOption === 'hybrid') && (
                                            <>
                                                <div>
                                                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>Monthly Salary per Employee (₹)</label>
                                                    <input
                                                        type="number"
                                                        className="glass-card"
                                                        style={{ width: '100%', padding: '8px', background: 'var(--bg-dark)', color: 'white', boxSizing: 'border-box' }}
                                                        value={monthlySalary}
                                                        onChange={e => setMonthlySalary(Math.max(0, parseFloat(e.target.value) || 0))}
                                                    />
                                                </div>
                                                <div>
                                                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>Annual Benefits per Employee (₹)</label>
                                                    <input
                                                        type="number"
                                                        className="glass-card"
                                                        style={{ width: '100%', padding: '8px', background: 'var(--bg-dark)', color: 'white', boxSizing: 'border-box' }}
                                                        value={benefitsCost}
                                                        onChange={e => setBenefitsCost(Math.max(0, parseFloat(e.target.value) || 0))}
                                                    />
                                                </div>
                                                <div>
                                                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>Recruitment Cost per Employee (₹)</label>
                                                    <input
                                                        type="number"
                                                        className="glass-card"
                                                        style={{ width: '100%', padding: '8px', background: 'var(--bg-dark)', color: 'white', boxSizing: 'border-box' }}
                                                        value={recruitmentCost}
                                                        onChange={e => setRecruitmentCost(Math.max(0, parseFloat(e.target.value) || 0))}
                                                    />
                                                </div>
                                                <div>
                                                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>Training Cost per Employee (₹)</label>
                                                    <input
                                                        type="number"
                                                        className="glass-card"
                                                        style={{ width: '100%', padding: '8px', background: 'var(--bg-dark)', color: 'white', boxSizing: 'border-box' }}
                                                        value={trainingCost}
                                                        onChange={e => setTrainingCost(Math.max(0, parseFloat(e.target.value) || 0))}
                                                    />
                                                </div>
                                                <div>
                                                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>Other Annual Cost per Employee (₹)</label>
                                                    <input
                                                        type="number"
                                                        className="glass-card"
                                                        style={{ width: '100%', padding: '8px', background: 'var(--bg-dark)', color: 'white', boxSizing: 'border-box' }}
                                                        value={otherHumanCost}
                                                        onChange={e => setOtherHumanCost(Math.max(0, parseFloat(e.target.value) || 0))}
                                                    />
                                                </div>
                                            </>
                                        )}

                                        {/* AI Expenses Fields */}
                                        {(expenseOption === 'ai' || expenseOption === 'hybrid') && (
                                            <>
                                                <div>
                                                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>AI Agent Sub. per month/agent (₹)</label>
                                                    <input
                                                        type="number"
                                                        className="glass-card"
                                                        style={{ width: '100%', padding: '8px', background: 'var(--bg-dark)', color: 'white', boxSizing: 'border-box' }}
                                                        value={aiSubscription}
                                                        onChange={e => setAiSubscription(Math.max(0, parseFloat(e.target.value) || 0))}
                                                    />
                                                </div>
                                                <div>
                                                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>AI Implementation Cost (₹/yr)</label>
                                                    <input
                                                        type="number"
                                                        className="glass-card"
                                                        style={{ width: '100%', padding: '8px', background: 'var(--bg-dark)', color: 'white', boxSizing: 'border-box' }}
                                                        value={implementationCost}
                                                        onChange={e => setImplementationCost(Math.max(0, parseFloat(e.target.value) || 0))}
                                                    />
                                                </div>
                                                <div>
                                                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>AI Integration Cost (₹/yr)</label>
                                                    <input
                                                        type="number"
                                                        className="glass-card"
                                                        style={{ width: '100%', padding: '8px', background: 'var(--bg-dark)', color: 'white', boxSizing: 'border-box' }}
                                                        value={integrationCost}
                                                        onChange={e => setIntegrationCost(Math.max(0, parseFloat(e.target.value) || 0))}
                                                    />
                                                </div>
                                                <div>
                                                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>AI Infrastructure Cost (₹/yr)</label>
                                                    <input
                                                        type="number"
                                                        className="glass-card"
                                                        style={{ width: '100%', padding: '8px', background: 'var(--bg-dark)', color: 'white', boxSizing: 'border-box' }}
                                                        value={infrastructureCost}
                                                        onChange={e => setInfrastructureCost(Math.max(0, parseFloat(e.target.value) || 0))}
                                                    />
                                                </div>
                                                <div>
                                                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>AI Maintenance Cost (₹/yr)</label>
                                                    <input
                                                        type="number"
                                                        className="glass-card"
                                                        style={{ width: '100%', padding: '8px', background: 'var(--bg-dark)', color: 'white', boxSizing: 'border-box' }}
                                                        value={maintenanceCost}
                                                        onChange={e => setMaintenanceCost(Math.max(0, parseFloat(e.target.value) || 0))}
                                                    />
                                                </div>
                                                <div>
                                                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>Other AI Recurring Cost (₹/yr)</label>
                                                    <input
                                                        type="number"
                                                        className="glass-card"
                                                        style={{ width: '100%', padding: '8px', background: 'var(--bg-dark)', color: 'white', boxSizing: 'border-box' }}
                                                        value={otherAiCost}
                                                        onChange={e => setOtherAiCost(Math.max(0, parseFloat(e.target.value) || 0))}
                                                    />
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                            );
                        })()}

                        {/* Calculation Results Block */}
                        {(() => {
                            const gap = Math.max(0, recommendedEmployees - currentEmployees);
                            let revenue = 0;
                            let formulaText = "";
                            let driverText = "";

                            if (selectedDept === 'Sales') {
                                revenue = gap * (localAssumptions.revenue_per_employee || 0);
                                formulaText = `${gap} employees × ₹${(localAssumptions.revenue_per_employee || 0).toLocaleString()} per employee`;
                                driverText = "Revenue per Employee";
                            } else if (selectedDept === 'Marketing') {
                                const leads = gap * (localAssumptions.leads_per_employee || 0);
                                revenue = leads * (localAssumptions.conversion_rate || 0) * (localAssumptions.average_customer_value || 0);
                                formulaText = `${leads.toLocaleString()} leads (${gap} employees × ${(localAssumptions.leads_per_employee || 0).toLocaleString()} leads/emp) × ${(localAssumptions.conversion_rate * 100).toFixed(1)}% conversion × ₹${(localAssumptions.average_customer_value || 0).toLocaleString()} average customer value`;
                                driverText = "Leads, Conversion Rate, Customer Value";
                            } else if (selectedDept === 'Operations') {
                                const capacity = gap * (localAssumptions.capacity_per_employee || 0);
                                revenue = capacity * (localAssumptions.utilization_rate || 0) * (localAssumptions.average_revenue_per_unit || 0);
                                formulaText = `${capacity.toLocaleString()} units capacity (${gap} employees × ${(localAssumptions.capacity_per_employee || 0).toLocaleString()} units/emp) × ${(localAssumptions.utilization_rate * 100).toFixed(1)}% utilization × ₹${(localAssumptions.average_revenue_per_unit || 0).toLocaleString()} average revenue per unit`;
                                driverText = "Capacity, Utilization, Revenue per Unit";
                            } else if (selectedDept === 'Customer Support') {
                                const customers = gap * (localAssumptions.customers_retained_per_employee || 0);
                                revenue = customers * (localAssumptions.average_customer_value || 0);
                                formulaText = `${customers.toLocaleString()} customers retained (${gap} employees × ${(localAssumptions.customers_retained_per_employee || 0).toLocaleString()} customers/emp) × ₹${(localAssumptions.average_customer_value || 0).toLocaleString()} average customer value`;
                                driverText = "Customers Retained, Customer Value";
                            } else {
                                revenue = gap * (localAssumptions.revenue_driver_multiplier || 0);
                                formulaText = `${gap} employees × ₹${(localAssumptions.revenue_driver_multiplier || 0).toLocaleString()} multiplier`;
                                driverText = "Revenue Driver Multiplier";
                            }

                            // EXPENSE CALCULATIONS FOR ALL THREE OPTIONS
                            // Option A: Human
                            const optAHumanSalary = gap * monthlySalary * 12;
                            const optAHumanOther = gap * (benefitsCost + recruitmentCost + trainingCost + otherHumanCost);
                            const optAExpense = optAHumanSalary + optAHumanOther;
                            const optANetImpact = revenue - optAExpense;
                            const optARoi = optAExpense > 0 ? (optANetImpact / optAExpense) * 100 : 0;

                            // Option B: AI
                            const optBAiSaaS = gap * aiSubscription * 12;
                            const optBAiOther = implementationCost + integrationCost + infrastructureCost + maintenanceCost + otherAiCost;
                            const optBExpense = optBAiSaaS + optBAiOther;
                            const optBNetImpact = revenue - optBExpense;
                            const optBRoi = optBExpense > 0 ? (optBNetImpact / optBExpense) * 100 : 0;

                            // Option C: Hybrid
                            const hybridHuman = Math.min(gap, hybridHumanCount);
                            const hybridAi = Math.max(0, gap - hybridHuman);
                            
                            const optCHumanSalary = hybridHuman * monthlySalary * 12;
                            const optCHumanOther = hybridHuman * (benefitsCost + recruitmentCost + trainingCost + otherHumanCost);
                            const optCHumanTotal = optCHumanSalary + optCHumanOther;

                            const optCAiSaaS = hybridAi * aiSubscription * 12;
                            // scale implementation/fixed costs proportionally or keep them flat
                            const optCAiOther = optBAiOther; 
                            const optCAiTotal = optCAiSaaS + optCAiOther;

                            const optCExpense = optCHumanTotal + optCAiTotal;
                            const optCNetImpact = revenue - optCExpense;
                            const optCRoi = optCExpense > 0 ? (optCNetImpact / optCExpense) * 100 : 0;

                            // Selected Option Calculations
                            let selectedExpense = 0;
                            let expenseFormulaText = "";
                            let expenseBreakdownList = [];

                            if (expenseOption === 'human') {
                                selectedExpense = optAExpense;
                                expenseFormulaText = `₹${optAHumanSalary.toLocaleString()} (Salary) + ₹${optAHumanOther.toLocaleString()} (Benefits, Recruitment, Training, Other)`;
                                expenseBreakdownList = [
                                    { label: 'Additional Employees', value: gap },
                                    { label: 'Annual Salary Cost', value: `₹${optAHumanSalary.toLocaleString()} (${gap} employees × ₹${monthlySalary.toLocaleString()}/mo × 12)` },
                                    { label: 'Annual Benefits Cost', value: `₹${(gap * benefitsCost).toLocaleString()} (${gap} employees × ₹${benefitsCost.toLocaleString()}/yr)` },
                                    { label: 'Recruitment Cost', value: `₹${(gap * recruitmentCost).toLocaleString()} (${gap} employees × ₹${recruitmentCost.toLocaleString()})` },
                                    { label: 'Training Cost', value: `₹${(gap * trainingCost).toLocaleString()} (${gap} employees × ₹${trainingCost.toLocaleString()})` },
                                    { label: 'Other Annual Costs', value: `₹${(gap * otherHumanCost).toLocaleString()} (${gap} employees × ₹${otherHumanCost.toLocaleString()}/yr)` },
                                ];
                            } else if (expenseOption === 'ai') {
                                selectedExpense = optBExpense;
                                expenseFormulaText = `₹${optBAiSaaS.toLocaleString()} (AI Subscriptions) + ₹${optBAiOther.toLocaleString()} (Implementation, Integration, Infrastructure, Maintenance, Other)`;
                                expenseBreakdownList = [
                                    { label: 'AI Agents Assigned', value: gap },
                                    { label: 'Annual Subscriptions', value: `₹${optBAiSaaS.toLocaleString()} (${gap} agents × ₹${aiSubscription.toLocaleString()}/mo × 12)` },
                                    { label: 'Implementation Cost', value: `₹${implementationCost.toLocaleString()}/yr` },
                                    { label: 'Integration Cost', value: `₹${integrationCost.toLocaleString()}/yr` },
                                    { label: 'Infrastructure Cost', value: `₹${infrastructureCost.toLocaleString()}/yr` },
                                    { label: 'Maintenance Cost', value: `₹${maintenanceCost.toLocaleString()}/yr` },
                                    { label: 'Other Recurring Costs', value: `₹${otherAiCost.toLocaleString()}/yr` },
                                ];
                            } else {
                                selectedExpense = optCExpense;
                                expenseFormulaText = `₹${optCHumanTotal.toLocaleString()} (Human Expense) + ₹${optCAiTotal.toLocaleString()} (AI Expense)`;
                                expenseBreakdownList = [
                                    { label: 'Hybrid Configuration', value: `${hybridHuman} Humans + ${hybridAi} AI Agents` },
                                    { label: 'Human Subtotal Expense', value: `₹${optCHumanTotal.toLocaleString()} (Salary: ₹${optCHumanSalary.toLocaleString()}, Other: ₹${optCHumanOther.toLocaleString()})` },
                                    { label: 'AI Subtotal Expense', value: `₹${optCAiTotal.toLocaleString()} (SaaS: ₹${optCAiSaaS.toLocaleString()}, Other: ₹${optCAiOther.toLocaleString()})` },
                                ];
                            }

                            const netImpact = revenue - selectedExpense;
                            const roi = selectedExpense > 0 ? (netImpact / selectedExpense) * 100 : 0;

                            // Determine financially recommended option
                            const optionsList = [
                                { name: 'Option A (Human Hiring)', net: optANetImpact, roi: optARoi, expense: optAExpense },
                                { name: 'Option B (AI / Automation)', net: optBNetImpact, roi: optBRoi, expense: optBExpense },
                                { name: 'Option C (Hybrid)', net: optCNetImpact, roi: optCRoi, expense: optCExpense }
                            ];
                            optionsList.sort((a, b) => b.net - a.net);
                            const bestOption = optionsList[0];

                            return (
                                <div>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '25px', marginBottom: '35px' }}>
                                        
                                        {/* 1. Revenue Opportunity Card */}
                                        <div className="glass-card" style={{ padding: '25px', background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.2)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                            <div>
                                                <div className="stat-label" style={{ fontSize: '11px', fontWeight: 'bold', color: '#10b981', textTransform: 'uppercase', letterSpacing: '1px' }}>💰 Revenue Opportunity</div>
                                                <div style={{ fontSize: '32px', fontWeight: 'bold', marginTop: '15px', color: '#10b981' }}>
                                                    ₹{revenue.toLocaleString()} <span style={{ fontSize: '14px', fontWeight: 'normal' }}>/ year</span>
                                                </div>
                                                <div style={{ fontSize: '13px', marginTop: '15px', color: 'var(--text-muted)' }}>
                                                    <strong>Revenue Driver:</strong> {driverText}
                                                </div>
                                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '8px', fontStyle: 'italic', background: 'rgba(0,0,0,0.2)', padding: '8px', borderRadius: '6px', border: '1px solid var(--glass-border)', lineHeight: '1.4' }}>
                                                    <strong>Formula:</strong> {formulaText}
                                                </div>
                                            </div>
                                            
                                            <div style={{ marginTop: '20px', borderTop: '1px solid var(--glass-border)', paddingTop: '15px' }}>
                                                <p style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: '1.5', margin: 0 }}>
                                                    <strong>Note:</strong> Revenue Opportunity represents potential additional revenue based on the selected assumptions. Employee salaries, hiring costs, AI costs, software costs, and other expenses are NOT included in this Revenue calculation. Expenses are calculated separately. Net Financial Impact and ROI are calculated only after applying the relevant expense/investment assumptions.
                                                </p>
                                                <p style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: '1.5', marginTop: '10px', marginBottom: 0 }}>
                                                    <strong>గమనిక:</strong> ఇది Revenue Opportunity మాత్రమే. ఇందులో employee salaries, hiring costs, AI costs, software costs లేదా ఇతర expenses కలపలేదు. Expenses separateగా calculate చేయబడతాయి. సంబంధిత expenses/investment ఆధారంగా Net Financial Impact మరియు ROI calculate చేయబడతాయి.
                                                </p>
                                            </div>
                                        </div>

                                        {/* 2. Additional Expense Card */}
                                        <div className="glass-card" style={{ padding: '25px', background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.2)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                            <div>
                                                <div className="stat-label" style={{ fontSize: '11px', fontWeight: 'bold', color: '#ef4444', textTransform: 'uppercase', letterSpacing: '1px' }}>💸 Additional Expense / Investment</div>
                                                <div style={{ fontSize: '32px', fontWeight: 'bold', marginTop: '15px', color: '#ef4444' }}>
                                                    ₹{selectedExpense.toLocaleString()} <span style={{ fontSize: '14px', fontWeight: 'normal' }}>/ year</span>
                                                </div>
                                                <div style={{ fontSize: '13px', marginTop: '15px', color: 'var(--text-muted)' }}>
                                                    <strong>Active Option:</strong> {expenseOption.toUpperCase()}
                                                </div>
                                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '8px', background: 'rgba(0,0,0,0.2)', padding: '8px', borderRadius: '6px', border: '1px solid var(--glass-border)', lineHeight: '1.4' }}>
                                                    <strong>Formula:</strong> {expenseFormulaText}
                                                </div>
                                            </div>

                                            <div style={{ marginTop: '20px', borderTop: '1px solid var(--glass-border)', paddingTop: '15px' }}>
                                                <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-main)' }}>Breakdown:</span>
                                                <ul style={{ paddingLeft: '18px', margin: '5px 0 0 0', fontSize: '11px', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                                                    {expenseBreakdownList.map((item, idx) => (
                                                        <li key={idx}><strong>{item.label}:</strong> {item.value}</li>
                                                    ))}
                                                </ul>
                                            </div>
                                        </div>

                                        {/* 3. Net Financial Impact Card */}
                                        <div className="glass-card" style={{ padding: '25px', background: netImpact >= 0 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--glass-border)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                            <div>
                                                <div className="stat-label" style={{ fontSize: '11px', fontWeight: 'bold', color: netImpact >= 0 ? '#10b981' : '#ef4444', textTransform: 'uppercase', letterSpacing: '1px' }}>📈 Net Financial Impact</div>
                                                <div style={{ fontSize: '32px', fontWeight: 'bold', marginTop: '15px', color: netImpact >= 0 ? '#10b981' : '#ef4444' }}>
                                                    ₹{netImpact.toLocaleString()} <span style={{ fontSize: '14px', fontWeight: 'normal' }}>/ year</span>
                                                </div>
                                                <div style={{ fontSize: '13px', marginTop: '15px', color: 'var(--text-muted)' }}>
                                                    <strong>Formula:</strong> Potential Additional Revenue − Additional Expense
                                                </div>
                                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '8px', fontStyle: 'italic', background: 'rgba(0,0,0,0.2)', padding: '8px', borderRadius: '6px', border: '1px solid var(--glass-border)', lineHeight: '1.4' }}>
                                                    <strong>Calculation:</strong> ₹{revenue.toLocaleString()} − ₹{selectedExpense.toLocaleString()}
                                                </div>
                                            </div>

                                            <div style={{ marginTop: '20px', borderTop: '1px solid var(--glass-border)', paddingTop: '15px' }}>
                                                <p style={{ fontSize: '12px', color: 'var(--text-main)', fontWeight: '600', margin: 0 }}>
                                                    {netImpact >= 0 ? '✔️ Net positive return expected.' : '❌ Net investment exceeds immediate value.'}
                                                </p>
                                            </div>
                                        </div>

                                        {/* 4. ROI Card */}
                                        <div className="glass-card" style={{ padding: '25px', background: roi >= 100 ? 'linear-gradient(135deg, rgba(99, 102, 241, 0.2), rgba(168, 85, 247, 0.2))' : 'rgba(255,255,255,0.02)', border: '1px solid var(--glass-border)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                            <div>
                                                <div className="stat-label" style={{ fontSize: '11px', fontWeight: 'bold', color: roi >= 0 ? 'var(--primary)' : '#ef4444', textTransform: 'uppercase', letterSpacing: '1px' }}>🎯 ROI (Return on Investment)</div>
                                                <div style={{ fontSize: '32px', fontWeight: 'bold', marginTop: '15px', color: roi >= 0 ? '#a855f7' : '#ef4444' }}>
                                                    {selectedExpense > 0 ? `${roi.toFixed(2)}%` : 'N/A'} <span style={{ fontSize: '14px', fontWeight: 'normal', color: 'var(--text-muted)' }}>Annual ROI</span>
                                                </div>
                                                <div style={{ fontSize: '13px', marginTop: '15px', color: 'var(--text-muted)' }}>
                                                    <strong>Formula:</strong> (Net Financial Impact ÷ Additional Expense) × 100
                                                </div>
                                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '8px', fontStyle: 'italic', background: 'rgba(0,0,0,0.2)', padding: '8px', borderRadius: '6px', border: '1px solid var(--glass-border)', lineHeight: '1.4' }}>
                                                    <strong>Calculation:</strong> (₹{netImpact.toLocaleString()} ÷ ₹{selectedExpense.toLocaleString()}) × 100
                                                </div>
                                            </div>

                                            <div style={{ marginTop: '20px', borderTop: '1px solid var(--glass-border)', paddingTop: '15px' }}>
                                                <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: 0 }}>
                                                    Calculated over a 12-month annual period.
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* 12. Human vs AI vs Hybrid Comparison / Recommendation */}
                                    <div className="glass-card" style={{ padding: '25px', background: 'rgba(99, 102, 241, 0.05)', border: '1px solid rgba(99, 102, 241, 0.2)', borderRadius: '12px' }}>
                                        <h3 style={{ margin: '0 0 15px 0', fontSize: '18px', color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <Sparkles color="var(--primary)" size={20} /> Compare Implementation Options
                                        </h3>
                                        
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '20px' }}>
                                            <div style={{ background: 'rgba(0,0,0,0.2)', padding: '15px', borderRadius: '8px', border: '1px solid var(--glass-border)' }}>
                                                <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-muted)' }}>Option A: Human Hiring</span>
                                                <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#fff', margin: '5px 0' }}>₹{optAExpense.toLocaleString()} Expense</div>
                                                <div style={{ fontSize: '14px', color: '#10b981' }}>Net: ₹{optANetImpact.toLocaleString()}</div>
                                                <div style={{ fontSize: '13px', color: 'var(--primary)' }}>ROI: {optAExpense > 0 ? `${optARoi.toFixed(1)}%` : 'N/A'}</div>
                                            </div>
                                            
                                            <div style={{ background: 'rgba(0,0,0,0.2)', padding: '15px', borderRadius: '8px', border: '1px solid var(--glass-border)' }}>
                                                <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-muted)' }}>Option B: AI / Automation</span>
                                                <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#fff', margin: '5px 0' }}>₹{optBExpense.toLocaleString()} Expense</div>
                                                <div style={{ fontSize: '14px', color: '#10b981' }}>Net: ₹{optBNetImpact.toLocaleString()}</div>
                                                <div style={{ fontSize: '13px', color: 'var(--primary)' }}>ROI: {optBExpense > 0 ? `${optBRoi.toFixed(1)}%` : 'N/A'}</div>
                                            </div>

                                            <div style={{ background: 'rgba(0,0,0,0.2)', padding: '15px', borderRadius: '8px', border: '1px solid var(--glass-border)' }}>
                                                <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-muted)' }}>Option C: Hybrid (Human+AI)</span>
                                                <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#fff', margin: '5px 0' }}>₹{optCExpense.toLocaleString()} Expense</div>
                                                <div style={{ fontSize: '14px', color: '#10b981' }}>Net: ₹{optCNetImpact.toLocaleString()}</div>
                                                <div style={{ fontSize: '13px', color: 'var(--primary)' }}>ROI: {optCExpense > 0 ? `${optCRoi.toFixed(1)}%` : 'N/A'}</div>
                                            </div>
                                        </div>

                                        <div style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '15px', borderRadius: '8px' }}>
                                            <h4 style={{ margin: '0 0 5px 0', color: '#10b981', fontSize: '14px', fontWeight: 'bold' }}>⭐ Financial Recommendation:</h4>
                                            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                                                Based on the calculations, <strong>{bestOption.name}</strong> offers the best Net Financial Impact of <strong>₹{bestOption.net.toLocaleString()}/year</strong> with an annual ROI of <strong>{bestOption.expense > 0 ? `${bestOption.roi.toFixed(1)}%` : 'N/A'}</strong>.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })()}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '40px' }}>
                        {/* Section: Best Practices */}
                        <div>
                            <h2 style={{ fontSize: '24px', marginBottom: '25px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <Star color="var(--secondary)" fill="var(--secondary)" size={24} />
                                Specific Job Best Practices
                            </h2>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
                                {result.best_practices?.map((practice, i) => (
                                    <div key={i} className="glass-card" style={{ padding: '25px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                        <div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                                                <span style={{ 
                                                    background: 'rgba(255,255,255,0.07)', 
                                                    padding: '4px 10px', 
                                                    borderRadius: '6px', 
                                                    fontSize: '12px',
                                                    fontWeight: '600',
                                                    color: 'var(--text-muted)'
                                                }}>
                                                    {practice.category}
                                                </span>
                                                <span style={{ 
                                                    background: getImpactColor(practice.impact),
                                                    padding: '4px 10px', 
                                                    borderRadius: '6px', 
                                                    fontSize: '12px',
                                                    fontWeight: '600',
                                                    color: '#fff'
                                                }}>
                                                    {practice.impact} Impact
                                                </span>
                                            </div>
                                            <h3 style={{ fontSize: '18px', marginBottom: '10px', color: 'var(--text-main)' }}>{practice.title}</h3>
                                            <p style={{ fontSize: '14px', lineHeight: '1.5', color: 'var(--text-muted)', margin: 0 }}>
                                                {practice.description}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default BestPractices
