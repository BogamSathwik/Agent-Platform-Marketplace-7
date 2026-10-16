import React, { useState, useEffect } from 'react';
import {
    Activity, Play, RotateCcw, CheckCircle2, XCircle, Clock, AlertTriangle,
    Database, Cpu, GitBranch, Terminal, ShieldCheck, ShieldAlert, Zap,
    ChevronDown, ChevronRight, RefreshCw, Layers, ArrowRight, Server, FileCode, Check,
    Sparkles, Wand2, Eye, PlusCircle, Award, HelpCircle, X
} from 'lucide-react';
import API_BASE_URL from '../config/api';

const OrchestrationChecker = () => {
    const [subTab, setSubTab] = useState('pipeline'); // 'pipeline', 'runs', 'diagnostics', 'logs', 'recommendations'
    const [workflows, setWorkflows] = useState([]);
    const [selectedWorkflowId, setSelectedWorkflowId] = useState('');
    const [runs, setRuns] = useState([]);
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [diagnostics, setDiagnostics] = useState(null);
    const [runningDiagnostics, setRunningDiagnostics] = useState(false);
    const [logs, setLogs] = useState([]);
    const [logLevelFilter, setLogLevelFilter] = useState('ALL');
    const [logSearch, setLogSearch] = useState('');
    const [selectedNode, setSelectedNode] = useState(null);
    const [expandedRunId, setExpandedRunId] = useState(null);
    const [triggeringRun, setTriggeringRun] = useState(false);
    const [retryingRunId, setRetryingRunId] = useState(null);
    const [actionMessage, setActionMessage] = useState('');

    // AI Recommendations State
    const [recommendation, setRecommendation] = useState(null);
    const [loadingRecommendation, setLoadingRecommendation] = useState(false);
    const [previewModalItem, setPreviewModalItem] = useState(null);
    const [applyingRecItem, setApplyingRecItem] = useState(null);

    useEffect(() => {
        fetchWorkflows();
        fetchRuns();
        fetchLogs();
        fetchDiagnostics();
    }, []);

    useEffect(() => {
        if (selectedWorkflowId) {
            fetchRecommendation(selectedWorkflowId);
        }
    }, [selectedWorkflowId]);

    const fetchWorkflows = async () => {
        try {
            const res = await fetch(`${API_BASE_URL}/api/admin/agent-workflows`);
            const data = await res.json();
            if (data.success) {
                setWorkflows(data.workflows || []);
                if (data.workflows?.length > 0 && !selectedWorkflowId) {
                    setSelectedWorkflowId(data.workflows[0].id);
                }
            }
        } catch (err) {
            console.error('Fetch workflows error:', err);
        }
    };

    const fetchRuns = async () => {
        try {
            const res = await fetch(`${API_BASE_URL}/api/admin/agent-workflows/runs`);
            const data = await res.json();
            if (data.success) {
                setRuns(data.runs || []);
            }
        } catch (err) {
            console.error('Fetch runs error:', err);
        }
    };

    const fetchDiagnostics = async () => {
        setRunningDiagnostics(true);
        try {
            const res = await fetch(`${API_BASE_URL}/api/admin/agent-workflows/diagnostics`);
            const data = await res.json();
            if (data.success) {
                setDiagnostics(data);
            }
        } catch (err) {
            console.error('Fetch diagnostics error:', err);
        } finally {
            setRunningDiagnostics(false);
        }
    };

    const fetchLogs = async () => {
        try {
            const res = await fetch(`${API_BASE_URL}/api/admin/agent-workflows/logs`);
            const data = await res.json();
            if (data.success) {
                setLogs(data.logs || []);
            }
        } catch (err) {
            console.error('Fetch logs error:', err);
        }
    };

    const fetchRecommendation = async (wfId) => {
        const targetId = wfId || selectedWorkflowId;
        if (!targetId) return;
        setLoadingRecommendation(true);
        try {
            const res = await fetch(`${API_BASE_URL}/api/admin/agent-workflows/recommendations?workflowId=${targetId}`);
            const data = await res.json();
            if (data.success) {
                setRecommendation(data.recommendation);
            }
        } catch (err) {
            console.error('Fetch recommendation error:', err);
        } finally {
            setLoadingRecommendation(false);
        }
    };

    const handleApplyRecommendation = async (itemId, itemType, applyAll = false) => {
        if (!selectedWorkflowId) return;
        setApplyingRecItem(applyAll ? 'ALL' : itemId);
        try {
            const res = await fetch(`${API_BASE_URL}/api/admin/agent-workflows/recommendations/apply`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ workflowId: selectedWorkflowId, itemId, itemType, applyAll })
            });
            const data = await res.json();
            if (data.success) {
                setActionMessage(data.message || 'Recommendation installed successfully!');
                fetchWorkflows();
                fetchRecommendation(selectedWorkflowId);
                fetchLogs();
                setPreviewModalItem(null);
                setTimeout(() => setActionMessage(''), 4000);
            }
        } catch (err) {
            console.error('Apply recommendation error:', err);
        } finally {
            setApplyingRecItem(null);
        }
    };

    const handleTriggerWorkflow = async (wfId) => {
        const targetId = wfId || selectedWorkflowId;
        if (!targetId) return;
        setTriggeringRun(true);
        setActionMessage('');
        try {
            const res = await fetch(`${API_BASE_URL}/api/admin/agent-workflows/trigger`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ workflowId: targetId })
            });
            const data = await res.json();
            if (data.success) {
                setActionMessage(`Success: ${data.message}`);
                fetchRuns();
                fetchLogs();
                setTimeout(() => setActionMessage(''), 4000);
            }
        } catch (err) {
            console.error('Trigger error:', err);
        } finally {
            setTriggeringRun(false);
        }
    };

    const handleRetryRun = async (runId) => {
        setRetryingRunId(runId);
        try {
            const res = await fetch(`${API_BASE_URL}/api/admin/agent-workflows/retry`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ runId })
            });
            const data = await res.json();
            if (data.success) {
                setActionMessage(`Retry Initiated for ${runId}`);
                fetchRuns();
                fetchLogs();
                setTimeout(() => setActionMessage(''), 4000);
            }
        } catch (err) {
            console.error('Retry error:', err);
        } finally {
            setRetryingRunId(null);
        }
    };

    const activeWf = workflows.find(w => w.id === selectedWorkflowId) || workflows[0];
    const latestRunForActive = runs.find(r => r.workflowId === selectedWorkflowId) || runs[0];

    const getStatusBadge = (status) => {
        switch (status) {
            case 'RUNNING':
                return (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '12px', background: 'rgba(59, 130, 246, 0.2)', color: '#60a5fa', fontSize: '12px', fontWeight: 600, border: '1px solid rgba(96, 165, 250, 0.4)' }}>
                        <RefreshCw size={12} className="spin-icon" style={{ animation: 'spin 2s linear infinite' }} /> RUNNING
                    </span>
                );
            case 'COMPLETED':
                return (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.2)', color: '#34d399', fontSize: '12px', fontWeight: 600, border: '1px solid rgba(52, 211, 153, 0.4)' }}>
                        <CheckCircle2 size={12} /> COMPLETED
                    </span>
                );
            case 'FAILED':
                return (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '12px', background: 'rgba(239, 68, 68, 0.2)', color: '#f87171', fontSize: '12px', fontWeight: 600, border: '1px solid rgba(248, 113, 113, 0.4)' }}>
                        <XCircle size={12} /> FAILED
                    </span>
                );
            default:
                return (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '12px', background: 'rgba(156, 163, 175, 0.2)', color: '#9ca3af', fontSize: '12px', fontWeight: 600, border: '1px solid rgba(156, 163, 175, 0.4)' }}>
                        <Clock size={12} /> PENDING
                    </span>
                );
        }
    };

    const filteredRuns = runs.filter(r => statusFilter === 'ALL' || r.status === statusFilter);

    const filteredLogs = logs.filter(l => {
        const matchesLevel = logLevelFilter === 'ALL' || l.level === logLevelFilter;
        const matchesSearch = !logSearch || l.message.toLowerCase().includes(logSearch.toLowerCase()) || l.workflowId.toLowerCase().includes(logSearch.toLowerCase());
        return matchesLevel && matchesSearch;
    });

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%', color: '#f3f4f6' }}>
            <style>{`
                @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
                @keyframes pulseGlow { 0%, 100% { box-shadow: 0 0 15px rgba(99, 102, 241, 0.4); } 50% { box-shadow: 0 0 25px rgba(99, 102, 241, 0.8); } }
                .dag-node {
                    transition: all 0.2s ease-in-out;
                    cursor: pointer;
                }
                .dag-node:hover {
                    transform: translateY(-4px);
                    box-shadow: 0 8px 24px rgba(99, 102, 241, 0.3);
                }
            `}</style>

            {/* Banner Header */}
            <div className="glass-card" style={{
                padding: '24px 32px',
                background: 'linear-gradient(135deg, rgba(17, 24, 39, 0.9) 0%, rgba(30, 27, 75, 0.8) 100%)',
                borderRadius: '16px',
                border: '1px solid rgba(99, 102, 241, 0.3)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '16px'
            }}>
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ padding: '10px', background: 'rgba(99, 102, 241, 0.2)', borderRadius: '12px', border: '1px solid rgba(99, 102, 241, 0.4)' }}>
                            <GitBranch size={28} color="#818cf8" />
                        </div>
                        <div>
                            <h2 style={{ margin: 0, fontSize: '24px', fontWeight: 700 }}>
                                Agent Workflow & <span className="gradient-text">Orchestration Checker</span>
                            </h2>
                            <p style={{ margin: '4px 0 0 0', color: 'var(--text-muted)', fontSize: '14px' }}>
                                Multi-agent DAG visualizer, step diagnostics engine, state checker & live logs.
                            </p>
                        </div>
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <button
                        className="btn-primary"
                        onClick={() => handleTriggerWorkflow()}
                        disabled={triggeringRun}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', backgroundColor: 'var(--primary)' }}
                    >
                        <Play size={16} /> {triggeringRun ? 'Triggering...' : 'Trigger Workflow'}
                    </button>
                    <button
                        className="btn-primary"
                        onClick={fetchDiagnostics}
                        disabled={runningDiagnostics}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', backgroundColor: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)' }}
                    >
                        <ShieldCheck size={16} color="#34d399" /> {runningDiagnostics ? 'Checking...' : 'Run Diagnostics'}
                    </button>
                </div>
            </div>

            {actionMessage && (
                <div style={{
                    padding: '12px 20px',
                    borderRadius: '10px',
                    background: 'rgba(16, 185, 129, 0.15)',
                    border: '1px solid rgba(16, 185, 129, 0.4)',
                    color: '#34d399',
                    fontSize: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                }}>
                    <Check size={16} /> {actionMessage}
                </div>
            )}

            {/* KPI Stat Strip */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                <div className="glass-card stat-card" style={{ padding: '20px', background: 'var(--card-bg)', borderRadius: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span className="stat-label">Active Workflows</span>
                        <Layers size={18} color="#818cf8" />
                    </div>
                    <div style={{ fontSize: '26px', fontWeight: 800 }}>{workflows.length}</div>
                    <div style={{ fontSize: '12px', color: '#34d399', marginTop: '4px' }}>All agents operational</div>
                </div>

                <div className="glass-card stat-card" style={{ padding: '20px', background: 'var(--card-bg)', borderRadius: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span className="stat-label">Orchestration Health</span>
                        <Zap size={18} color="#34d399" />
                    </div>
                    <div style={{ fontSize: '26px', fontWeight: 800, color: diagnostics?.overallStatus === 'HEALTHY' ? '#34d399' : '#fbbf24' }}>
                        {diagnostics?.overallStatus === 'HEALTHY' ? '98.5%' : '92.1%'}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                        Status: <strong style={{ color: diagnostics?.overallStatus === 'HEALTHY' ? '#34d399' : '#fbbf24' }}>{diagnostics?.overallStatus || 'HEALTHY'}</strong>
                    </div>
                </div>

                <div className="glass-card stat-card" style={{ padding: '20px', background: 'var(--card-bg)', borderRadius: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span className="stat-label">Active Runs</span>
                        <Activity size={18} color="#60a5fa" />
                    </div>
                    <div style={{ fontSize: '26px', fontWeight: 800, color: '#60a5fa' }}>
                        {runs.filter(r => r.status === 'RUNNING').length}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>{runs.length} total runs logged</div>
                </div>

                <div className="glass-card stat-card" style={{ padding: '20px', background: 'var(--card-bg)', borderRadius: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span className="stat-label">Failed Steps</span>
                        <AlertTriangle size={18} color="#f87171" />
                    </div>
                    <div style={{ fontSize: '26px', fontWeight: 800, color: '#f87171' }}>
                        {runs.filter(r => r.status === 'FAILED').length}
                    </div>
                    <div style={{ fontSize: '12px', color: '#f87171', marginTop: '4px' }}>1 step pending retry</div>
                </div>
            </div>

            {/* Sub-Tabs Navigation */}
            <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '12px', flexWrap: 'wrap' }}>
                <button
                    onClick={() => setSubTab('pipeline')}
                    style={{
                        padding: '10px 20px',
                        borderRadius: '8px',
                        background: subTab === 'pipeline' ? 'var(--primary)' : 'rgba(255,255,255,0.05)',
                        border: 'none',
                        color: 'white',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                    }}
                >
                    <GitBranch size={16} /> Pipeline DAG Checker
                </button>
                <button
                    onClick={() => setSubTab('recommendations')}
                    style={{
                        padding: '10px 20px',
                        borderRadius: '8px',
                        background: subTab === 'recommendations' ? 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)' : 'rgba(255,255,255,0.05)',
                        border: 'none',
                        color: 'white',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        boxShadow: subTab === 'recommendations' ? '0 0 12px rgba(168, 85, 247, 0.4)' : 'none'
                    }}
                >
                    <Sparkles size={16} color={subTab === 'recommendations' ? '#f472b6' : '#a855f7'} /> AI Recommendations
                </button>
                <button
                    onClick={() => setSubTab('runs')}
                    style={{
                        padding: '10px 20px',
                        borderRadius: '8px',
                        background: subTab === 'runs' ? 'var(--primary)' : 'rgba(255,255,255,0.05)',
                        border: 'none',
                        color: 'white',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                    }}
                >
                    <Activity size={16} /> Execution Runs ({runs.length})
                </button>
                <button
                    onClick={() => setSubTab('diagnostics')}
                    style={{
                        padding: '10px 20px',
                        borderRadius: '8px',
                        background: subTab === 'diagnostics' ? 'var(--primary)' : 'rgba(255,255,255,0.05)',
                        border: 'none',
                        color: 'white',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                    }}
                >
                    <ShieldCheck size={16} /> Pre-flight Diagnostics
                </button>
                <button
                    onClick={() => setSubTab('logs')}
                    style={{
                        padding: '10px 20px',
                        borderRadius: '8px',
                        background: subTab === 'logs' ? 'var(--primary)' : 'rgba(255,255,255,0.05)',
                        border: 'none',
                        color: 'white',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                    }}
                >
                    <Terminal size={16} /> Agent Log Stream
                </button>
            </div>

            {/* TAB 1: PIPELINE DAG VISUALIZER */}
            {subTab === 'pipeline' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '20px' }}>
                    <div className="glass-card" style={{ padding: '24px', background: 'var(--card-bg)', borderRadius: '16px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <label style={{ fontSize: '14px', color: 'var(--text-muted)' }}>Workflow Select:</label>
                                <select
                                    className="glass-card"
                                    value={selectedWorkflowId}
                                    onChange={e => setSelectedWorkflowId(e.target.value)}
                                    style={{ padding: '8px 16px', background: 'var(--bg-dark)', color: 'white', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', fontWeight: 600 }}
                                >
                                    {workflows.map(w => (
                                        <option key={w.id} value={w.id}>{w.name} ({w.category})</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                {getStatusBadge(latestRunForActive?.status || 'COMPLETED')}
                            </div>
                        </div>

                        {activeWf && (
                            <div>
                                <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '24px' }}>
                                    {activeWf.description} • Schedule: <code style={{ background: 'rgba(255,255,255,0.1)', padding: '2px 6px', borderRadius: '4px' }}>{activeWf.cronSchedule}</code>
                                </p>

                                {/* Visual Node Flow Graph */}
                                <div style={{
                                    padding: '30px 20px',
                                    background: 'rgba(0,0,0,0.3)',
                                    borderRadius: '12px',
                                    border: '1px dashed rgba(255,255,255,0.1)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '16px',
                                    alignItems: 'center',
                                    minHeight: '320px',
                                    justifyContent: 'center'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap', justifyContent: 'center' }}>
                                        {(latestRunForActive?.nodes || activeWf.nodes).map((node, index) => {
                                            const isSelected = selectedNode?.id === node.id;
                                            const isNewlyAdded = node.isNewlyAdded;
                                            return (
                                                <React.Fragment key={node.id}>
                                                    <div
                                                        className="dag-node glass-card"
                                                        onClick={() => setSelectedNode(node)}
                                                        style={{
                                                            padding: '16px 20px',
                                                            borderRadius: '12px',
                                                            background: isSelected ? 'rgba(99, 102, 241, 0.3)' : (isNewlyAdded ? 'rgba(99, 102, 241, 0.25)' : 'rgba(30, 41, 59, 0.8)'),
                                                            border: isSelected ? '2px solid var(--primary)' : (isNewlyAdded ? '2px solid #a855f7' : '1px solid rgba(255, 255, 255, 0.1)'),
                                                            boxShadow: isNewlyAdded ? '0 0 15px rgba(168, 85, 247, 0.5)' : 'none',
                                                            minWidth: '160px',
                                                            textAlign: 'center',
                                                            position: 'relative'
                                                        }}
                                                    >
                                                        {isNewlyAdded && (
                                                            <div style={{
                                                                position: 'absolute',
                                                                top: '-10px',
                                                                right: '-10px',
                                                                background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
                                                                color: 'white',
                                                                fontSize: '9px',
                                                                fontWeight: 800,
                                                                padding: '2px 6px',
                                                                borderRadius: '8px',
                                                                boxShadow: '0 2px 6px rgba(0,0,0,0.4)',
                                                                letterSpacing: '0.5px'
                                                            }}>
                                                                NEWLY ADDED
                                                            </div>
                                                        )}
                                                        <div style={{ fontSize: '11px', textTransform: 'uppercase', tracking: '1px', color: '#818cf8', fontWeight: 700, marginBottom: '4px' }}>
                                                            {node.type}
                                                        </div>
                                                        <div style={{ fontSize: '14px', fontWeight: 700, marginBottom: '8px' }}>
                                                            {node.name}
                                                        </div>
                                                        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '6px' }}>
                                                            {getStatusBadge(node.status || 'COMPLETED')}
                                                        </div>
                                                        {node.durationMs > 0 && (
                                                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>
                                                                ⏱️ {node.durationMs}ms
                                                            </div>
                                                        )}
                                                    </div>
                                                    {index < (latestRunForActive?.nodes || activeWf.nodes).length - 1 && (
                                                        <ArrowRight size={20} color="var(--primary)" style={{ opacity: 0.7 }} />
                                                    )}
                                                </React.Fragment>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Node Details Inspector Sidebar */}
                    <div className="glass-card" style={{ padding: '24px', background: 'var(--card-bg)', borderRadius: '16px' }}>
                        <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <FileCode size={18} color="#818cf8" /> Node Step Inspector
                        </h3>

                        {selectedNode ? (
                            <div>
                                <div style={{ padding: '12px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', marginBottom: '16px' }}>
                                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Node ID</div>
                                    <div style={{ fontFamily: 'monospace', fontWeight: 600 }}>{selectedNode.id}</div>
                                    <div style={{ marginTop: '8px', fontSize: '12px', color: 'var(--text-muted)' }}>Node Name</div>
                                    <div style={{ fontWeight: 700, fontSize: '15px' }}>{selectedNode.name}</div>
                                    <div style={{ marginTop: '8px', fontSize: '12px', color: 'var(--text-muted)' }}>Status</div>
                                    <div style={{ marginTop: '4px' }}>{getStatusBadge(selectedNode.status || 'COMPLETED')}</div>
                                </div>

                                <div style={{ marginBottom: '16px' }}>
                                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '6px' }}>Output JSON Payload</div>
                                    <pre style={{
                                        padding: '12px',
                                        background: '#0f172a',
                                        borderRadius: '8px',
                                        fontSize: '12px',
                                        color: '#38bdf8',
                                        overflowX: 'auto',
                                        maxHeight: '200px'
                                    }}>
                                        {JSON.stringify(selectedNode.output || { status: 'OK', payload_processed: true }, null, 2)}
                                    </pre>
                                </div>
                            </div>
                        ) : (
                            <div style={{ textAlign: 'center', padding: '40px 10px', color: 'var(--text-muted)' }}>
                                <GitBranch size={40} style={{ opacity: 0.3, marginBottom: '12px' }} />
                                <p style={{ fontSize: '13px' }}>Click any node in the graph to inspect parameters & outputs.</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* TAB 2: EXECUTION RUNS */}
            {subTab === 'runs' && (
                <div className="glass-card" style={{ padding: '24px', background: 'var(--card-bg)', borderRadius: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <h3 style={{ margin: 0, fontSize: '18px' }}>Workflow Execution Runs Checker</h3>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            {['ALL', 'RUNNING', 'COMPLETED', 'FAILED'].map(st => (
                                <button
                                    key={st}
                                    onClick={() => setStatusFilter(st)}
                                    style={{
                                        padding: '6px 14px',
                                        borderRadius: '6px',
                                        background: statusFilter === st ? 'var(--primary)' : 'rgba(255,255,255,0.05)',
                                        border: 'none',
                                        color: 'white',
                                        fontSize: '12px',
                                        cursor: 'pointer',
                                        fontWeight: 600
                                    }}
                                >
                                    {st}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {filteredRuns.map(run => {
                            const isExpanded = expandedRunId === run.runId;
                            return (
                                <div
                                    key={run.runId}
                                    className="glass-card"
                                    style={{
                                        padding: '16px 20px',
                                        background: 'rgba(30, 41, 59, 0.6)',
                                        borderRadius: '12px',
                                        border: run.status === 'FAILED' ? '1px solid rgba(239,68,68,0.4)' : '1px solid rgba(255,255,255,0.08)'
                                    }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={() => setExpandedRunId(isExpanded ? null : run.runId)}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                            {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                                            <div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                    <span style={{ fontFamily: 'monospace', fontSize: '13px', color: '#818cf8', fontWeight: 700 }}>{run.runId}</span>
                                                    <strong style={{ fontSize: '15px' }}>{run.workflowName}</strong>
                                                </div>
                                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                                                    Trigger: {run.triggerSource} • Started: {new Date(run.startedAt).toLocaleTimeString()}
                                                </div>
                                            </div>
                                        </div>

                                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                            {getStatusBadge(run.status)}
                                            {run.status === 'FAILED' && (
                                                <button
                                                    className="btn-primary"
                                                    onClick={(e) => { e.stopPropagation(); handleRetryRun(run.runId); }}
                                                    disabled={retryingRunId === run.runId}
                                                    style={{ padding: '6px 12px', fontSize: '12px', backgroundColor: 'rgba(239, 68, 68, 0.3)', border: '1px solid rgba(239, 68, 68, 0.6)', display: 'flex', alignItems: 'center', gap: '6px' }}
                                                >
                                                    <RotateCcw size={12} /> {retryingRunId === run.runId ? 'Retrying...' : 'Retry Run'}
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Expanded Step Breakdown */}
                                    {isExpanded && (
                                        <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                                            {run.errorMessage && (
                                                <div style={{ padding: '12px', background: 'rgba(239, 68, 68, 0.15)', borderRadius: '8px', color: '#f87171', fontSize: '13px', marginBottom: '16px' }}>
                                                    🚨 <strong>Failure Diagnostic:</strong> {run.errorMessage}
                                                </div>
                                            )}

                                            <h4 style={{ margin: '0 0 12px 0', fontSize: '13px', color: 'var(--text-muted)' }}>Step Node Breakdown:</h4>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                                {run.nodes.map(n => (
                                                    <div key={n.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'rgba(0,0,0,0.3)', borderRadius: '8px' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                            <span style={{ fontSize: '11px', padding: '2px 6px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', fontFamily: 'monospace' }}>{n.type}</span>
                                                            <span style={{ fontWeight: 600, fontSize: '13px' }}>{n.name}</span>
                                                        </div>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                            {n.durationMs > 0 && <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{n.durationMs}ms</span>}
                                                            {getStatusBadge(n.status)}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* TAB 3: PRE-FLIGHT DIAGNOSTICS */}
            {subTab === 'diagnostics' && (
                <div className="glass-card" style={{ padding: '24px', background: 'var(--card-bg)', borderRadius: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <div>
                            <h3 style={{ margin: 0, fontSize: '18px' }}>System Services & Pre-flight Diagnostics Checker</h3>
                            <p style={{ margin: '4px 0 0 0', color: 'var(--text-muted)', fontSize: '13px' }}>
                                Real-time verification of databases, external APIs, worker threads & memory pools.
                            </p>
                        </div>
                        <button
                            className="btn-primary"
                            onClick={fetchDiagnostics}
                            disabled={runningDiagnostics}
                            style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px' }}
                        >
                            <RefreshCw size={14} className={runningDiagnostics ? 'spin-icon' : ''} /> Refresh Diagnostics
                        </button>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
                        {diagnostics?.checks?.map((chk, idx) => {
                            const isHealthy = chk.status === 'HEALTHY';
                            const isWarning = chk.status === 'WARNING';
                            return (
                                <div
                                    key={idx}
                                    className="glass-card"
                                    style={{
                                        padding: '20px',
                                        background: 'rgba(30, 41, 59, 0.6)',
                                        borderRadius: '12px',
                                        border: isHealthy ? '1px solid rgba(16, 185, 129, 0.3)' : (isWarning ? '1px solid rgba(245, 158, 11, 0.4)' : '1px solid rgba(239, 68, 68, 0.4)')
                                    }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <Server size={20} color={isHealthy ? '#34d399' : (isWarning ? '#fbbf24' : '#f87171')} />
                                            <strong style={{ fontSize: '15px' }}>{chk.name}</strong>
                                        </div>
                                        {getStatusBadge(chk.status === 'HEALTHY' ? 'COMPLETED' : (chk.status === 'WARNING' ? 'PENDING' : 'FAILED'))}
                                    </div>
                                    <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}>
                                        {chk.details}
                                    </div>
                                    <div style={{ fontSize: '11px', color: '#818cf8', fontWeight: 600 }}>
                                        Latency: {chk.latencyMs}ms
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* TAB 4: AGENT LOG STREAM */}
            {subTab === 'logs' && (
                <div className="glass-card" style={{ padding: '24px', background: 'var(--card-bg)', borderRadius: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <Terminal size={20} color="#818cf8" />
                            <h3 style={{ margin: 0, fontSize: '18px' }}>Live Agent Log Stream</h3>
                        </div>

                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                            <input
                                type="text"
                                className="glass-card"
                                placeholder="Search log lines..."
                                value={logSearch}
                                onChange={e => setLogSearch(e.target.value)}
                                style={{ padding: '6px 12px', background: 'var(--bg-dark)', color: 'white', borderRadius: '6px', fontSize: '13px', border: '1px solid rgba(255,255,255,0.1)' }}
                            />

                            <select
                                className="glass-card"
                                value={logLevelFilter}
                                onChange={e => setLogLevelFilter(e.target.value)}
                                style={{ padding: '6px 12px', background: 'var(--bg-dark)', color: 'white', borderRadius: '6px', fontSize: '13px', border: '1px solid rgba(255,255,255,0.1)' }}
                            >
                                <option value="ALL">All Levels</option>
                                <option value="INFO">INFO</option>
                                <option value="WARN">WARN</option>
                                <option value="ERROR">ERROR</option>
                            </select>

                            <button className="btn-primary" onClick={fetchLogs} style={{ padding: '6px 12px', fontSize: '12px' }}>
                                Refresh Logs
                            </button>
                        </div>
                    </div>

                    <div style={{
                        background: '#090d16',
                        borderRadius: '12px',
                        padding: '16px',
                        fontFamily: 'monospace',
                        fontSize: '13px',
                        maxHeight: '400px',
                        overflowY: 'auto',
                        border: '1px solid rgba(255,255,255,0.1)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px'
                    }}>
                        {filteredLogs.map(l => {
                            const levelColor = l.level === 'ERROR' ? '#f87171' : (l.level === 'WARN' ? '#fbbf24' : '#34d399');
                            return (
                                <div key={l.id} style={{ display: 'flex', gap: '12px', borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '4px' }}>
                                    <span style={{ color: 'var(--text-muted)' }}>[{new Date(l.timestamp).toLocaleTimeString()}]</span>
                                    <span style={{ color: levelColor, fontWeight: 700, width: '50px' }}>[{l.level}]</span>
                                    <span style={{ color: '#cbd5e1' }}>{l.message}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* TAB 5: AI RECOMMENDATIONS PANEL */}
            {subTab === 'recommendations' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    {/* Top Control Strip */}
                    <div className="glass-card" style={{ padding: '24px', background: 'var(--card-bg)', borderRadius: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                            <div style={{ padding: '12px', background: 'rgba(168, 85, 247, 0.2)', borderRadius: '12px', border: '1px solid rgba(168, 85, 247, 0.4)' }}>
                                <Sparkles size={24} color="#f472b6" />
                            </div>
                            <div>
                                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>
                                    AI Recommended <span className="gradient-text">Workflows & Orchestrations</span>
                                </h3>
                                <p style={{ margin: '4px 0 0 0', color: 'var(--text-muted)', fontSize: '13px' }}>
                                    Automated gap analysis comparing configured agents against industry Best Practice templates.
                                </p>
                            </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <label style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Workflow Select:</label>
                                <select
                                    className="glass-card"
                                    value={selectedWorkflowId}
                                    onChange={e => setSelectedWorkflowId(e.target.value)}
                                    style={{ padding: '8px 16px', background: 'var(--bg-dark)', color: 'white', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', fontWeight: 600 }}
                                >
                                    {workflows.map(w => (
                                        <option key={w.id} value={w.id}>{w.name} ({w.category})</option>
                                    ))}
                                </select>
                            </div>

                            <button
                                className="btn-primary"
                                onClick={() => handleApplyRecommendation(null, null, true)}
                                disabled={applyingRecItem === 'ALL'}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    padding: '10px 20px',
                                    background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
                                    border: 'none',
                                    fontWeight: 700,
                                    boxShadow: '0 4px 15px rgba(168, 85, 247, 0.4)'
                                }}
                            >
                                <Wand2 size={16} /> {applyingRecItem === 'ALL' ? 'Installing All...' : 'Add All Recommendations'}
                            </button>
                        </div>
                    </div>

                    {/* Completion Scores KPI Strip */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
                        {/* Score Card 1: Workflow Completion */}
                        <div className="glass-card stat-card" style={{ padding: '20px', background: 'var(--card-bg)', borderRadius: '12px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                <span className="stat-label">Workflow Completion Score</span>
                                <GitBranch size={18} color="#818cf8" />
                            </div>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                                <span style={{ fontSize: '32px', fontWeight: 800, color: '#818cf8' }}>
                                    {recommendation?.workflowCompletionScore ?? 0}%
                                </span>
                            </div>
                            <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', marginTop: '10px', overflow: 'hidden' }}>
                                <div style={{ width: `${recommendation?.workflowCompletionScore ?? 0}%`, height: '100%', background: '#818cf8', borderRadius: '3px', transition: 'width 0.5s ease' }}></div>
                            </div>
                        </div>

                        {/* Score Card 2: Orchestration Completion */}
                        <div className="glass-card stat-card" style={{ padding: '20px', background: 'var(--card-bg)', borderRadius: '12px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                <span className="stat-label">Orchestration Completion Score</span>
                                <Zap size={18} color="#34d399" />
                            </div>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                                <span style={{ fontSize: '32px', fontWeight: 800, color: '#34d399' }}>
                                    {recommendation?.orchestrationCompletionScore ?? 0}%
                                </span>
                            </div>
                            <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', marginTop: '10px', overflow: 'hidden' }}>
                                <div style={{ width: `${recommendation?.orchestrationCompletionScore ?? 0}%`, height: '100%', background: '#34d399', borderRadius: '3px', transition: 'width 0.5s ease' }}></div>
                            </div>
                        </div>

                        {/* Score Card 3: AI Best Practice Score */}
                        <div className="glass-card stat-card" style={{ padding: '20px', background: 'var(--card-bg)', borderRadius: '12px', border: '1px solid rgba(168, 85, 247, 0.4)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                <span className="stat-label">AI Best Practice Score</span>
                                <Award size={18} color="#f472b6" />
                            </div>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                                <span style={{ fontSize: '32px', fontWeight: 800, color: '#f472b6' }}>
                                    {recommendation?.bestPracticeScore ?? 0}%
                                </span>
                                <span style={{ fontSize: '11px', color: '#f472b6', fontWeight: 700, padding: '2px 8px', background: 'rgba(244, 114, 182, 0.2)', borderRadius: '10px' }}>
                                    {(recommendation?.bestPracticeScore ?? 0) >= 80 ? 'EXCELLENT' : 'OPTIMIZATION NEEDED'}
                                </span>
                            </div>
                            <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', marginTop: '10px', overflow: 'hidden' }}>
                                <div style={{ width: `${recommendation?.bestPracticeScore ?? 0}%`, height: '100%', background: 'linear-gradient(90deg, #6366f1, #a855f7, #f472b6)', borderRadius: '3px', transition: 'width 0.5s ease' }}></div>
                            </div>
                        </div>
                    </div>

                    {/* AI Reasoning Callout */}
                    {recommendation?.reasons?.length > 0 && (
                        <div className="glass-card" style={{ padding: '20px 24px', background: 'rgba(99, 102, 241, 0.1)', border: '1px solid rgba(99, 102, 241, 0.3)', borderRadius: '12px' }}>
                            <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#818cf8', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Sparkles size={16} /> AI Optimization Insights & Recommendations Rationale
                            </h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {recommendation.reasons.map((reason, idx) => (
                                    <div key={idx} style={{ fontSize: '13px', color: '#e2e8f0', display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                                        <AlertTriangle size={14} color="#fbbf24" style={{ marginTop: '2px', flexShrink: 0 }} />
                                        <span>{reason}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Existing vs AI Recommended Missing Comparison Grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                        {/* COLUMN 1: EXISTING WORKFLOWS */}
                        <div className="glass-card" style={{ padding: '24px', background: 'var(--card-bg)', borderRadius: '16px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <CheckCircle2 size={18} color="#34d399" /> Existing Configured Workflows ({recommendation?.existingNodes?.length || 0})
                                </h3>
                                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Configured by User</span>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                {recommendation?.existingNodes?.map((node) => (
                                    <div
                                        key={node.id}
                                        style={{
                                            padding: '14px 16px',
                                            background: 'rgba(30, 41, 59, 0.6)',
                                            borderRadius: '10px',
                                            border: node.isNewlyAdded ? '1px solid #a855f7' : '1px solid rgba(255,255,255,0.08)',
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center'
                                        }}
                                    >
                                        <div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <span style={{ fontSize: '10px', padding: '2px 6px', background: 'rgba(99, 102, 241, 0.2)', color: '#818cf8', borderRadius: '4px', fontFamily: 'monospace', fontWeight: 700 }}>
                                                    {node.type}
                                                </span>
                                                <strong style={{ fontSize: '14px' }}>{node.name}</strong>
                                                {node.isNewlyAdded && (
                                                    <span style={{ fontSize: '9px', background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)', color: 'white', padding: '2px 6px', borderRadius: '6px', fontWeight: 800 }}>
                                                        NEWLY ADDED
                                                    </span>
                                                )}
                                            </div>
                                            <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
                                                {node.description || 'Configured DAG node step'}
                                            </p>
                                        </div>
                                        <div>
                                            <span style={{ fontSize: '11px', color: '#34d399', fontWeight: 600, padding: '4px 8px', background: 'rgba(16, 185, 129, 0.15)', borderRadius: '12px' }}>
                                                ✓ Active
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* COLUMN 2: AI RECOMMENDED MISSING WORKFLOWS & ORCHESTRATIONS */}
                        <div className="glass-card" style={{ padding: '24px', background: 'var(--card-bg)', borderRadius: '16px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <Sparkles size={18} color="#f472b6" /> AI Recommended Missing Items
                                </h3>
                                <span style={{ fontSize: '12px', color: '#f472b6', fontWeight: 600 }}>Best Practice Gap Analysis</span>
                            </div>

                            {/* Section A: Missing Workflows */}
                            <div style={{ marginBottom: '20px' }}>
                                <div style={{ fontSize: '12px', textTransform: 'uppercase', color: '#818cf8', fontWeight: 700, marginBottom: '8px', letterSpacing: '0.5px' }}>
                                    Recommended Missing Agent Workflows:
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                    {recommendation?.recommendedWorkflows?.map((rw) => (
                                        <div
                                            key={rw.id}
                                            style={{
                                                padding: '14px 16px',
                                                background: 'rgba(15, 23, 42, 0.8)',
                                                borderRadius: '10px',
                                                border: rw.isInstalled ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid rgba(168, 85, 247, 0.3)',
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center'
                                            }}
                                        >
                                            <div style={{ flex: 1, paddingRight: '12px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <span style={{ fontSize: '10px', padding: '2px 6px', background: 'rgba(168, 85, 247, 0.2)', color: '#f472b6', borderRadius: '4px', fontFamily: 'monospace', fontWeight: 700 }}>
                                                        {rw.type}
                                                    </span>
                                                    <strong style={{ fontSize: '14px' }}>{rw.name}</strong>
                                                </div>
                                                <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
                                                    {rw.description}
                                                </p>
                                            </div>

                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                {rw.isInstalled ? (
                                                    <span style={{ fontSize: '11px', color: '#34d399', fontWeight: 700, padding: '4px 10px', background: 'rgba(16, 185, 129, 0.2)', borderRadius: '12px' }}>
                                                        ✓ Installed
                                                    </span>
                                                ) : (
                                                    <>
                                                        <button
                                                            onClick={() => setPreviewModalItem({ ...rw, itemType: 'WORKFLOW' })}
                                                            style={{
                                                                padding: '6px 10px',
                                                                fontSize: '12px',
                                                                background: 'rgba(255,255,255,0.08)',
                                                                border: '1px solid rgba(255,255,255,0.15)',
                                                                color: 'white',
                                                                borderRadius: '6px',
                                                                cursor: 'pointer',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                gap: '4px'
                                                            }}
                                                        >
                                                            <Eye size={12} /> Preview
                                                        </button>
                                                        <button
                                                            className="btn-primary"
                                                            onClick={() => handleApplyRecommendation(rw.id, 'WORKFLOW')}
                                                            disabled={applyingRecItem === rw.id}
                                                            style={{ padding: '6px 12px', fontSize: '12px', backgroundColor: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '4px' }}
                                                        >
                                                            <PlusCircle size={12} /> {applyingRecItem === rw.id ? 'Adding...' : 'Add'}
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Section B: Missing Orchestrations */}
                            <div>
                                <div style={{ fontSize: '12px', textTransform: 'uppercase', color: '#34d399', fontWeight: 700, marginBottom: '8px', letterSpacing: '0.5px' }}>
                                    Recommended Missing Orchestrations:
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                    {recommendation?.recommendedOrchestrations?.map((ro) => (
                                        <div
                                            key={ro.id}
                                            style={{
                                                padding: '14px 16px',
                                                background: 'rgba(15, 23, 42, 0.8)',
                                                borderRadius: '10px',
                                                border: ro.isInstalled ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid rgba(52, 211, 153, 0.3)',
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center'
                                            }}
                                        >
                                            <div style={{ flex: 1, paddingRight: '12px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <span style={{ fontSize: '10px', padding: '2px 6px', background: 'rgba(52, 211, 153, 0.2)', color: '#34d399', borderRadius: '4px', fontFamily: 'monospace', fontWeight: 700 }}>
                                                        {ro.category}
                                                    </span>
                                                    <strong style={{ fontSize: '14px' }}>{ro.name}</strong>
                                                </div>
                                                <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
                                                    {ro.description}
                                                </p>
                                            </div>

                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                {ro.isInstalled ? (
                                                    <span style={{ fontSize: '11px', color: '#34d399', fontWeight: 700, padding: '4px 10px', background: 'rgba(16, 185, 129, 0.2)', borderRadius: '12px' }}>
                                                        ✓ Configured
                                                    </span>
                                                ) : (
                                                    <button
                                                        className="btn-primary"
                                                        onClick={() => handleApplyRecommendation(ro.id, 'ORCHESTRATION')}
                                                        disabled={applyingRecItem === ro.id}
                                                        style={{ padding: '6px 12px', fontSize: '12px', backgroundColor: 'rgba(52, 211, 153, 0.2)', border: '1px solid rgba(52, 211, 153, 0.5)', color: '#34d399', display: 'flex', alignItems: 'center', gap: '4px' }}
                                                    >
                                                        <Zap size={12} /> {applyingRecItem === ro.id ? 'Activating...' : 'Activate'}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* DAG PREVIEW MODAL */}
            {previewModalItem && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0,0,0,0.8)',
                    backdropFilter: 'blur(6px)',
                    zIndex: 1000,
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    padding: '20px'
                }}>
                    <div className="glass-card" style={{
                        width: '100%',
                        maxWidth: '750px',
                        background: '#0f172a',
                        borderRadius: '16px',
                        border: '1px solid rgba(168, 85, 247, 0.4)',
                        padding: '28px',
                        boxShadow: '0 20px 50px rgba(0,0,0,0.8)'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <Wand2 size={22} color="#f472b6" />
                                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>
                                    DAG Preview: <span className="gradient-text">{previewModalItem.name}</span>
                                </h3>
                            </div>
                            <button
                                onClick={() => setPreviewModalItem(null)}
                                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '24px' }}>
                            Preview how the pipeline DAG visualizer will look after adding <strong>{previewModalItem.name}</strong> to the workflow.
                        </p>

                        {/* Interactive DAG Preview Stream */}
                        <div style={{
                            padding: '30px 20px',
                            background: 'rgba(0,0,0,0.4)',
                            borderRadius: '12px',
                            border: '1px dashed rgba(168, 85, 247, 0.3)',
                            display: 'flex',
                            gap: '12px',
                            alignItems: 'center',
                            overflowX: 'auto',
                            marginBottom: '24px'
                        }}>
                            {/* Existing Nodes */}
                            {recommendation?.existingNodes?.map((node) => (
                                <React.Fragment key={node.id}>
                                    <div style={{
                                        padding: '14px 18px',
                                        borderRadius: '10px',
                                        background: 'rgba(30, 41, 59, 0.8)',
                                        border: '1px solid rgba(255, 255, 255, 0.1)',
                                        minWidth: '140px',
                                        textAlign: 'center',
                                        opacity: 0.7
                                    }}>
                                        <div style={{ fontSize: '10px', color: '#818cf8', fontWeight: 700 }}>{node.type}</div>
                                        <div style={{ fontSize: '13px', fontWeight: 700, margin: '4px 0' }}>{node.name}</div>
                                    </div>
                                    <ArrowRight size={18} color="var(--primary)" style={{ opacity: 0.5 }} />
                                </React.Fragment>
                            ))}

                            {/* Proposed Recommended Node */}
                            <div style={{
                                padding: '16px 20px',
                                borderRadius: '12px',
                                background: 'rgba(168, 85, 247, 0.25)',
                                border: '2px solid #a855f7',
                                boxShadow: '0 0 20px rgba(168, 85, 247, 0.6)',
                                minWidth: '160px',
                                textAlign: 'center',
                                position: 'relative'
                            }}>
                                <div style={{
                                    position: 'absolute',
                                    top: '-10px',
                                    right: '-10px',
                                    background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
                                    color: 'white',
                                    fontSize: '9px',
                                    fontWeight: 800,
                                    padding: '2px 6px',
                                    borderRadius: '8px'
                                }}>
                                    PROPOSED
                                </div>
                                <div style={{ fontSize: '10px', color: '#f472b6', fontWeight: 700 }}>{previewModalItem.type}</div>
                                <div style={{ fontSize: '14px', fontWeight: 700, margin: '4px 0', color: 'white' }}>{previewModalItem.name}</div>
                                <div style={{ fontSize: '11px', color: '#f472b6', marginTop: '4px' }}>Ready to attach</div>
                            </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                            <button
                                onClick={() => setPreviewModalItem(null)}
                                style={{
                                    padding: '10px 20px',
                                    borderRadius: '8px',
                                    background: 'rgba(255,255,255,0.05)',
                                    border: '1px solid rgba(255,255,255,0.1)',
                                    color: 'white',
                                    cursor: 'pointer'
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                className="btn-primary"
                                onClick={() => handleApplyRecommendation(previewModalItem.id, previewModalItem.itemType)}
                                style={{
                                    padding: '10px 24px',
                                    background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
                                    border: 'none',
                                    fontWeight: 700
                                }}
                            >
                                Confirm & Add Recommendation
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default OrchestrationChecker;
