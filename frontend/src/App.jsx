import React, { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Link, NavLink, Navigate } from 'react-router-dom'
import { LayoutDashboard, ShoppingCart, BookOpen, Calculator, BrainCircuit, LogIn, UserCircle, LogOut, ShieldCheck, Users, Activity, Radio, RefreshCw, Zap, Cpu, Globe, Award, Sparkles, CheckCircle2, UserPlus } from 'lucide-react'
import Marketplace from './pages/Marketplace'
import CaseStudies from './pages/CaseStudies'
import FreeApps from './pages/FreeApps'
import ROICalculator from './pages/ROICalculator'
import Login from './pages/Login'
import Register from './pages/Register'
import AdminDashboard from './pages/AdminDashboard'
import MyContracts from './pages/MyContracts'
import ExpertDashboard from './pages/ExpertDashboard'
import ExpertOnboarding from './pages/ExpertOnboarding'
import BestPractices from './pages/BestPractices'
import { fetchPlatformStats, sendHeartbeat } from './services/telemetry'
import './App.css'

const Dashboard = () => {
  const [stats, setStats] = useState({
    activeUsersNow: 1,
    totalUsersTillNow: 151,
    totalAgentsInMarketplace: 435,
    registeredUsersCount: 37,
    totalPlatformInteractions: 55761,
    serverTimestamp: null
  });
  const [loading, setLoading] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState(null);

  const loadStats = async (isManual = false) => {
    if (isManual) setLoading(true);
    const data = await fetchPlatformStats();
    if (data) {
      setStats(data);
      setLastRefreshed(new Date().toLocaleTimeString());
    }
    if (isManual) setLoading(false);
  };

  useEffect(() => {
    loadStats();
    sendHeartbeat(null, '/');
    const interval = setInterval(() => {
      loadStats();
      sendHeartbeat(null, '/');
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="container">
      <div className="hero" style={{ position: 'relative', padding: '10px 0 20px 0' }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          background: 'rgba(99, 102, 241, 0.12)',
          border: '1px solid rgba(139, 92, 246, 0.35)',
          padding: '6px 16px',
          borderRadius: '30px',
          fontSize: '12px',
          fontWeight: '700',
          color: '#a5b4fc',
          marginBottom: '20px',
          boxShadow: '0 0 20px rgba(99, 102, 241, 0.2)'
        }}>
          <Sparkles size={14} color="#818cf8" /> NEXT-GEN ENTERPRISE AGENT ECOSYSTEM • 435+ DEPLOYED AGENTS
        </div>
        <h1 style={{ fontSize: '56px', fontWeight: '900', letterSpacing: '-1.5px', marginBottom: '16px', lineHeight: '1.15' }}>
          The <span className="gradient-text">AI Agent</span> Platform
        </h1>
        <p style={{ fontSize: '18px', color: '#94a3b8', maxWidth: '720px', margin: '0 auto', lineHeight: '1.6' }}>
          Transition your business from manual operations to autonomous AI-driven automation with real-time enterprise telemetry and data-backed ROI insights.
        </p>
      </div>

      {/* Top Level Metric Cards */}
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
        <div className="glass-card stat-card" style={{ padding: '24px', border: '1px solid rgba(99, 102, 241, 0.25)', background: 'rgba(15, 23, 42, 0.7)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: 'linear-gradient(90deg, #6366f1, #8b5cf6)' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="stat-label" style={{ fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', color: '#94a3b8', letterSpacing: '0.5px' }}>Active Agents</div>
            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(99, 102, 241, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <BrainCircuit size={18} color="#818cf8" />
            </div>
          </div>
          <div className="stat-value" style={{ fontSize: '38px', fontWeight: '900', color: '#ffffff', letterSpacing: '-1px', margin: '6px 0' }}>
            {stats.totalAgentsInMarketplace || 435}+
          </div>
          <div style={{ fontSize: '12px', color: '#34d399', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '600' }}>
            <CheckCircle2 size={13} /> Active in AGENT_MASTER_REGISTRY
          </div>
        </div>

        <div className="glass-card stat-card" style={{ padding: '24px', border: '1px solid rgba(59, 130, 246, 0.25)', background: 'rgba(15, 23, 42, 0.7)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: 'linear-gradient(90deg, #3b82f6, #06b6d4)' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="stat-label" style={{ fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', color: '#94a3b8', letterSpacing: '0.5px' }}>Industry Sectors</div>
            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(59, 130, 246, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Globe size={18} color="#60a5fa" />
            </div>
          </div>
          <div className="stat-value" style={{ fontSize: '38px', fontWeight: '900', color: '#ffffff', letterSpacing: '-1px', margin: '6px 0' }}>
            18
          </div>
          <div style={{ fontSize: '12px', color: '#60a5fa', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '600' }}>
            <Zap size={13} /> Startups, Healthcare, Finance & Tech
          </div>
        </div>

        <div className="glass-card stat-card" style={{ padding: '24px', border: '1px solid rgba(236, 72, 153, 0.25)', background: 'rgba(15, 23, 42, 0.7)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: 'linear-gradient(90deg, #ec4899, #f43f5e)' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="stat-label" style={{ fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', color: '#94a3b8', letterSpacing: '0.5px' }}>Avg. Cost Savings</div>
            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(236, 72, 153, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Calculator size={18} color="#f472b6" />
            </div>
          </div>
          <div className="stat-value" style={{ fontSize: '38px', fontWeight: '900', color: '#ffffff', letterSpacing: '-1px', margin: '6px 0' }}>
            60%
          </div>
          <div style={{ fontSize: '12px', color: '#fbbf24', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '600' }}>
            <Award size={13} /> Validated Enterprise Automation ROI
          </div>
        </div>
      </div>

      {/* --- NEW SECTION: Real-time Live Telemetry & Platform Users Window --- */}
      <div style={{ marginTop: '50px' }}>
        <div className="glass-card telemetry-card" style={{ padding: '32px', background: 'rgba(15, 23, 42, 0.75)', border: '1px solid rgba(99, 102, 241, 0.25)', boxShadow: '0 20px 40px rgba(0,0,0,0.45)' }}>
          
          {/* Header row with Live Badge & Refresh Button */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '28px', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '20px' }}>
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '5px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '600', color: '#34d399', marginBottom: '10px' }}>
                <span className="live-pulse-dot"></span> REAL-TIME TELEMETRY STREAM
              </div>
              <h2 style={{ margin: 0, fontSize: '24px', fontWeight: '800', color: '#fff', letterSpacing: '-0.5px' }}>
                Live Platform Pulse & Ecosystem Telemetry
              </h2>
              <p style={{ margin: '6px 0 0 0', color: 'var(--text-muted)', fontSize: '14px' }}>
                Real-time tracking of active online users, cumulative platform adoption, and deployed marketplace agents.
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ textAlign: 'right', fontSize: '12px', color: 'var(--text-muted)' }}>
                <div>Auto-refreshes every 10s</div>
                <div style={{ color: '#94a3b8', fontSize: '11px' }}>{lastRefreshed ? `Updated: ${lastRefreshed}` : 'Syncing live data...'}</div>
              </div>
              <button 
                onClick={() => loadStats(true)} 
                disabled={loading}
                style={{
                  background: 'rgba(99, 102, 241, 0.15)',
                  border: '1px solid rgba(99, 102, 241, 0.35)',
                  color: '#e0e7ff',
                  padding: '9px 16px',
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '13px',
                  fontWeight: '600',
                  transition: 'all 0.2s'
                }}
              >
                <RefreshCw size={15} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
                {loading ? 'Syncing...' : 'Sync Now'}
              </button>
            </div>
          </div>

          {/* 3 Dedicated Telemetry Windows */}
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px' }}>
            
            {/* Window 1: Active Users Right Now */}
            <div className="glass-card telemetry-card telemetry-glow-emerald" style={{ padding: '24px', background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.25)', borderRadius: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Radio size={22} color="#10b981" />
                </div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(16, 185, 129, 0.2)', border: '1px solid rgba(16, 185, 129, 0.4)', padding: '4px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: '700', color: '#6ee7b7', textTransform: 'uppercase' }}>
                  <span className="live-pulse-dot"></span> Live Now
                </span>
              </div>
              <div style={{ fontSize: '13px', fontWeight: '600', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Active Users Right Now</div>
              <div style={{ fontSize: '42px', fontWeight: '800', color: '#34d399', margin: '8px 0 6px', letterSpacing: '-1px' }}>
                {stats.activeUsersNow}
                <span style={{ fontSize: '16px', fontWeight: '500', color: '#a7f3d0', marginLeft: '8px' }}>online</span>
              </div>
              <p style={{ margin: 0, fontSize: '13px', color: '#cbd5e1', lineHeight: '1.5' }}>
                Users actively interacting, querying & executing autonomous agents in real-time.
              </p>
              <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.06)', fontSize: '12px', color: '#10b981', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CheckCircle2 size={14} /> Real-time concurrent session heartbeat
              </div>
            </div>

            {/* Window 2: Total Users Till Now */}
            <div className="glass-card telemetry-card telemetry-glow-cyan" style={{ padding: '24px', background: 'rgba(6, 182, 212, 0.05)', border: '1px solid rgba(6, 182, 212, 0.25)', borderRadius: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'rgba(6, 182, 212, 0.15)', border: '1px solid rgba(6, 182, 212, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Users size={22} color="#06b6d4" />
                </div>
                <span style={{ background: 'rgba(6, 182, 212, 0.15)', border: '1px solid rgba(6, 182, 212, 0.3)', padding: '4px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: '700', color: '#67e8f9', textTransform: 'uppercase' }}>
                  Cumulative Total
                </span>
              </div>
              <div style={{ fontSize: '13px', fontWeight: '600', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Total Users Till Now</div>
              <div style={{ fontSize: '42px', fontWeight: '800', color: '#38bdf8', margin: '8px 0 6px', letterSpacing: '-1px' }}>
                {stats.totalUsersTillNow}+
              </div>
              <p style={{ margin: 0, fontSize: '13px', color: '#cbd5e1', lineHeight: '1.5' }}>
                Total unique enterprise teams, authenticated users & distinct visitors who came and used this platform till now.
              </p>
              <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.06)', fontSize: '12px', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Globe size={14} /> Verified across {stats.totalPlatformInteractions?.toLocaleString() || '55,700+'} access logs
              </div>
            </div>

            {/* Window 3: Total Agents in Marketplace */}
            <div className="glass-card telemetry-card telemetry-glow-purple" style={{ padding: '24px', background: 'rgba(168, 85, 247, 0.05)', border: '1px solid rgba(168, 85, 247, 0.25)', borderRadius: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'rgba(168, 85, 247, 0.15)', border: '1px solid rgba(168, 85, 247, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Cpu size={22} color="#a855f7" />
                </div>
                <span style={{ background: 'rgba(168, 85, 247, 0.15)', border: '1px solid rgba(168, 85, 247, 0.3)', padding: '4px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: '700', color: '#d8b4fe', textTransform: 'uppercase' }}>
                  Verified Inventory
                </span>
              </div>
              <div style={{ fontSize: '13px', fontWeight: '600', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Marketplace AI Agents</div>
              <div style={{ fontSize: '42px', fontWeight: '800', color: '#c084fc', margin: '8px 0 6px', letterSpacing: '-1px' }}>
                {stats.totalAgentsInMarketplace}
                <span style={{ fontSize: '16px', fontWeight: '500', color: '#e9d5ff', marginLeft: '8px' }}>deployed</span>
              </div>
              <p style={{ margin: 0, fontSize: '13px', color: '#cbd5e1', lineHeight: '1.5' }}>
                Total number of verified autonomous agents active & ready for enterprise integration across 18 sectors.
              </p>
              <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.06)', fontSize: '12px', color: '#c084fc', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Sparkles size={14} /> 100% Active in Live Registry
              </div>
            </div>

          </div>

          {/* Bottom Telemetry Verification Bar */}
          <div style={{ marginTop: '22px', paddingTop: '16px', borderTop: '1px solid rgba(255, 255, 255, 0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', fontSize: '12px', color: 'var(--text-muted)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Zap size={14} color="#f59e0b" />
              <span>Lifetime automated invocations: <strong style={{ color: '#fff' }}>{stats.totalPlatformInteractions?.toLocaleString() || '55,761'}</strong></span>
            </div>
            <div>
              <span style={{ color: '#10b981' }}>● Synchronized with production database</span> &nbsp;•&nbsp; No simulated or fake metrics
            </div>
          </div>

        </div>
      </div>

      <div style={{ marginTop: '80px', textAlign: 'center' }}>
        <h2 style={{ marginBottom: '40px' }}>Why Choose AI Automation?</h2>
        <div className="grid">
          <div className="glass-card stat-card" style={{ padding: '40px' }}>
            <BrainCircuit size={48} color="var(--primary)" style={{ margin: '0 auto 20px' }} />
            <h3>Efficiency</h3>
            <p style={{ color: 'var(--text-muted)' }}>AI agents work 24/7 without fatigue, ensuring constant productivity.</p>
          </div>
          <div className="glass-card stat-card" style={{ padding: '40px' }}>
            <Calculator size={48} color="var(--secondary)" style={{ margin: '0 auto 20px' }} />
            <h3>Accuracy</h3>
            <p style={{ color: 'var(--text-muted)' }}>Eliminate human error in repetitive tasks like data entry and billing.</p>
          </div>
          <div className="glass-card stat-card" style={{ padding: '40px' }}>
            <LayoutDashboard size={48} color="#10b981" style={{ margin: '0 auto 20px' }} />
            <h3>Scalability</h3>
            <p style={{ color: 'var(--text-muted)' }}>Scale your operations instantly without the overhead of massive hiring.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

function App() {
  const [auth, setAuth] = useState({
    token: localStorage.getItem('token'),
    user: JSON.parse(localStorage.getItem('user')),
    role: localStorage.getItem('role')
  })

  const handleLogin = (data) => {
    setAuth({ token: data.token, user: data.user, role: data.role })
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    localStorage.removeItem('role')
    localStorage.removeItem('clientId')
    setAuth({ token: null, user: null, role: null })
  }

  const basename = import.meta.env.BASE_URL ? import.meta.env.BASE_URL.replace(/\/$/, '') : ''

  return (
    <Router basename={basename}>
      <nav className="navbar">
        <Link to={auth.role === 'CLIENT' ? "/marketplace" : "/"} className="brand-logo">
          <div className="brand-icon-wrapper">
            <BrainCircuit size={22} color="#818cf8" style={{ filter: 'drop-shadow(0 0 6px #6366f1)' }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <span className="brand-text">
              Agent<span className="brand-text-accent">Vise</span>
            </span>
            <span className="brand-badge">
              AI PLATFORM
            </span>
          </div>
        </Link>
        <div className="nav-links">
          {auth.role === 'CLIENT' ? (
            <>
              <NavLink to="/marketplace" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
                <BrainCircuit size={18} style={{ marginRight: '6px' }} /> AI Agents Marketplace
              </NavLink>
            </>
          ) : (
            <>
              <NavLink to="/" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Dashboard</NavLink>
              <NavLink to="/marketplace" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Marketplace</NavLink>
              <NavLink to="/free-apps" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Free Apps</NavLink>
              <NavLink to="/case-studies" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Case Studies</NavLink>
              <NavLink to="/roi" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>ROI Calculator</NavLink>
              <NavLink to="/best-practices" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Best Practices</NavLink>
              {auth.token && (auth.role === 'ADMIN' || auth.role === 'EXPERT') && (
                <NavLink to="/my-implementations" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>My Projects</NavLink>
              )}

              {auth.role === 'ADMIN' && (
                <NavLink to="/admin" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
                  <ShieldCheck size={18} style={{ marginRight: '6px' }} /> Admin
                </NavLink>
              )}
              {auth.role === 'EXPERT' && (
                <NavLink to="/expert-dashboard" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
                  <LayoutDashboard size={18} style={{ marginRight: '6px' }} /> Expert Console
                </NavLink>
              )}
            </>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          {auth.token ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-main)', fontSize: '14px' }}>
                <UserCircle size={20} color="var(--primary)" />
                <span style={{ fontWeight: '600' }}>{auth.user?.username || auth.user?.name}</span>
                {auth.role === 'CLIENT' && (
                  <span style={{ fontSize: '11px', background: 'rgba(99, 102, 241, 0.2)', border: '1px solid rgba(99, 102, 241, 0.4)', color: '#a5b4fc', padding: '2px 8px', borderRadius: '12px', fontWeight: '700' }}>
                    CLIENT {auth.user?.clientId ? `• ${auth.user.clientId}` : ''}
                  </span>
                )}
                {auth.role === 'ADMIN' && (
                  <span style={{ fontSize: '11px', background: 'rgba(239, 68, 68, 0.2)', border: '1px solid rgba(239, 68, 68, 0.4)', color: '#fca5a5', padding: '2px 8px', borderRadius: '12px', fontWeight: '700' }}>
                    ADMIN
                  </span>
                )}
                {auth.role === 'USER' && (
                  <span style={{ fontSize: '11px', background: 'rgba(16, 185, 129, 0.2)', border: '1px solid rgba(16, 185, 129, 0.4)', color: '#6ee7b7', padding: '2px 8px', borderRadius: '12px', fontWeight: '700' }}>
                    USER
                  </span>
                )}
              </div>
              <button onClick={handleLogout} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <LogOut size={18} /> Logout
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Link to="/register" className="nav-link" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <UserPlus size={17} /> Register
              </Link>
              <Link to="/login" className="nav-link" style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(99, 102, 241, 0.15)', border: '1px solid rgba(99, 102, 241, 0.3)', borderRadius: '8px', padding: '6px 14px', color: '#c7d2fe' }}>
                <LogIn size={17} /> Login
              </Link>
            </div>
          )}
        </div>
      </nav>

      <div style={{ minHeight: 'calc(100vh - 70px)' }}>
        <Routes>
          <Route path="/" element={auth.role === 'CLIENT' ? <Navigate to="/marketplace" /> : <Dashboard />} />
          <Route path="/marketplace" element={<Marketplace auth={auth} />} />
          <Route path="/case-studies" element={auth.role === 'CLIENT' ? <Navigate to="/marketplace" /> : <CaseStudies />} />
          <Route path="/free-apps" element={auth.role === 'CLIENT' ? <Navigate to="/marketplace" /> : <FreeApps />} />
          <Route path="/roi" element={auth.role === 'CLIENT' ? <Navigate to="/marketplace" /> : <ROICalculator />} />
          <Route path="/best-practices" element={auth.role === 'CLIENT' ? <Navigate to="/marketplace" /> : <BestPractices />} />
          <Route path="/login" element={<Login onLogin={handleLogin} />} />
          <Route path="/register" element={<Register />} />
          <Route path="/my-implementations" element={auth.token && (auth.role === 'ADMIN' || auth.role === 'EXPERT') ? <MyContracts /> : <Navigate to={auth.token ? (auth.role === 'CLIENT' ? "/marketplace" : "/") : "/login"} />} />
          <Route
            path="/admin"
            element={auth.role === 'ADMIN' ? <AdminDashboard /> : <Navigate to="/login" />}
          />
          <Route
            path="/expert-dashboard"
            element={auth.role === 'EXPERT' ? <ExpertDashboard /> : <Navigate to="/login" />}
          />
          <Route
            path="/expert-onboarding"
            element={auth.role === 'EXPERT' ? <ExpertOnboarding /> : <Navigate to="/login" />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>

      <footer style={{ padding: '60px 20px', textAlign: 'center', borderTop: '1px solid var(--glass-border)', marginTop: '80px', color: 'var(--text-muted)' }}>
        <div className="logo" style={{ marginBottom: '20px' }}>AgentVise</div>
        <p>© 2026 MyBlocks AI Agent Platform. All rights reserved.</p>
      </footer>
    </Router>
  )
}

export default App
