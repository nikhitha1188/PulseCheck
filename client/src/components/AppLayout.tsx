import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function AppLayout() {
  const { user, logout } = useAuth()
  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/">
          <span className="brand-mark" aria-hidden="true">P</span>
          <span>PulseCheck</span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/" end>Monitors</NavLink>
        </nav>
        <div className="account-menu">
          <span className="account-name">{user?.name}</span>
          <button className="button button-quiet" onClick={logout}>Sign out</button>
        </div>
      </header>
      <Outlet />
    </div>
  )
}
