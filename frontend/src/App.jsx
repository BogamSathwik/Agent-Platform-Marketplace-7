import React, { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Link, NavLink, Navigate } from 'react-router-dom'
import { LayoutDashboard, ShoppingCart, BookOpen, Calculator, BrainCircuit, LogIn, UserCircle, LogOut, ShieldCheck } from 'lucide-react'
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
import './App.css'

const Dashboard = () => (
  <div className="container">
    <div className="hero">
      <h1>The <span className="gradient-text">AI Agent</span> Platform</h1>
      <p>Transition your business from manual operations to AI-driven automation with data-backed insights.</p>
    </div>
    <div className="grid">
      <div className="glass-card stat-card">
        <div className="stat-label">Active Agents</div>
        <div className="stat-value">124</div>
      </div>
      <div className="glass-card stat-card">
        <div className="stat-label">Industry Sectors</div>
        <div className="stat-value">18</div>
      </div>
      <div className="glass-card stat-card">
        <div className="stat-label">Avg. Cost Savings</div>
        <div className="stat-value">60%</div>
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
)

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
    setAuth({ token: null, user: null, role: null })
  }

  return (
    <Router>
      <nav className="navbar">
        <Link to="/" className="logo">AgentVise</Link>
        <div className="nav-links">
          <NavLink to="/" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Dashboard</NavLink>
          <NavLink to="/marketplace" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Marketplace</NavLink>
          <NavLink to="/free-apps" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Free Apps</NavLink>
          <NavLink to="/case-studies" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Case Studies</NavLink>
          <NavLink to="/roi" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>ROI Calculator</NavLink>
          <NavLink to="/best-practices" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Best Practices</NavLink>
          {auth.token && <NavLink to="/my-implementations" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>My Projects</NavLink>}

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
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          {auth.token ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-main)', fontSize: '14px' }}>
                <UserCircle size={20} color="var(--primary)" />
                {auth.user?.name}
              </div>
              <button onClick={handleLogout} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <LogOut size={18} /> Logout
              </button>
            </div>
          ) : (
            <Link to="/login" className="nav-link" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <LogIn size={18} /> Login
            </Link>
          )}
        </div>
      </nav>

      <div style={{ minHeight: 'calc(100vh - 70px)' }}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/marketplace" element={<Marketplace />} />
          <Route path="/case-studies" element={<CaseStudies />} />
          <Route path="/free-apps" element={<FreeApps />} />
          <Route path="/roi" element={<ROICalculator />} />
          <Route path="/best-practices" element={<BestPractices />} />
          <Route path="/login" element={<Login onLogin={handleLogin} />} />
          <Route path="/register" element={<Register />} />
          <Route path="/my-implementations" element={auth.token ? <MyContracts /> : <Navigate to="/login" />} />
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
        </Routes>
      </div>

      <footer style={{ padding: '60px 20px', textAlign: 'center', borderTop: '1px solid var(--glass-border)', marginTop: '80px', color: 'var(--text-muted)' }}>
        <div className="logo" style={{ marginBottom: '20px' }}>AgentVise</div>
        <p>© 2026 i3techno AI Agent Platform. All rights reserved.</p>
      </footer>
    </Router>
  )
}

export default App
