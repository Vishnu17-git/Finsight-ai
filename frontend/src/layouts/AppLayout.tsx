import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { WebImage } from '../components/WebImage'
import { useAuth } from '../features/auth/context/useAuth'

const navigation = [
  { to: '/organizations', label: 'Organizations', icon: 'O' },
  { to: '/accounts', label: 'Accounts', icon: '$' },
  { to: '/dashboard', label: 'Overview', icon: '◫' },
  { to: '/portfolio', label: 'Portfolio', icon: '▤' },
  { to: '/transactions', label: 'Transactions', icon: '⇄' },
  { to: '/risk', label: 'Risk & insights', icon: '⌁' },
  { to: '/alerts', label: 'Alerts', icon: '◉', badge: '3' },
  { to: '/reports', label: 'Reports', icon: '▧' },
]

const PROFILE_AVATAR_URL =
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'

function pageTitle(pathname: string) {
  return navigation.find((item) => item.to === pathname)?.label ?? 'Workspace'
}

export function AppLayout() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { endSession } = useAuth()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  async function handleSignOut() {
    try {
      await endSession()
    } finally {
      navigate('/login', { replace: true })
    }
  }

  return (
    <div className="app-shell">
      {mobileNavOpen && (
        <div
          className="sidebar-backdrop"
          aria-hidden="true"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      <aside className={`sidebar ${mobileNavOpen ? 'open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-header">
          <NavLink className="brand" to="/dashboard" onClick={() => setMobileNavOpen(false)}>
            <span className="brand-mark" aria-hidden="true">F</span>
            <span>finsight<span className="brand-ai">AI</span></span>
          </NavLink>
          <button
            type="button"
            className="sidebar-close-btn"
            aria-label="Close navigation menu"
            onClick={() => setMobileNavOpen(false)}
          >
            ✕
          </button>
        </div>

        <div className="workspace-label">WORKSPACE</div>
        <div className="workspace-switcher" aria-label="Current workspace">
          <span className="workspace-avatar" aria-hidden="true">F</span>
          <span className="workspace-copy">
            <strong>FinSight workspace</strong>
            <small>Preview environment</small>
          </span>
        </div>

        <nav className="nav-list">
          {navigation.map((item) => (
            <NavLink
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              key={item.to}
              to={item.to}
              onClick={() => setMobileNavOpen(false)}
            >
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
              {item.badge && <span className="nav-count" aria-label={`${item.badge} active alerts`}>{item.badge}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="plan-card">
            <div className="plan-icon" aria-hidden="true">✦</div>
            <strong>Financial clarity</strong>
            <p>Connect account data to unlock personalized AI insights and live risk scoring.</p>
            <NavLink to="/risk" className="plan-cta" onClick={() => setMobileNavOpen(false)}>
              Explore risk models <span aria-hidden="true">→</span>
            </NavLink>
          </div>

          <div className="profile-strip">
            <WebImage
              src={PROFILE_AVATAR_URL}
              alt="Workspace analyst profile"
              fallbackLabel="FA"
              className="profile-avatar-img"
            />
            <div className="profile-copy">
              <strong>FinSight Analyst</strong>
              <small>Private session</small>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              aria-label="Open navigation menu"
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen(true)}
            >
              ☰
            </button>
            <div className="breadcrumb">
              Workspace <span aria-hidden="true">/</span> <strong>{pageTitle(pathname)}</strong>
            </div>
          </div>

          <div className="topbar-actions">
            <span className="updated">
              <span className="preview-dot" aria-hidden="true" />
              Private workspace
            </span>
            <NavLink to="/alerts" className="icon-button notification-button" aria-label="View alerts">
              <span aria-hidden="true">🔔</span>
              <i aria-hidden="true" />
            </NavLink>
            <button className="signout-button" type="button" onClick={handleSignOut}>
              Sign out
            </button>
          </div>
        </header>

        <div className="page-wrap">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
