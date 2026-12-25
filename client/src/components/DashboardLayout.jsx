import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  BellIcon,
  CloseIcon,
  GraduationCapIcon,
  LogOutIcon,
  MenuIcon,
} from './Icons';

function getInitials(name = 'U') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'U';
}

export default function DashboardLayout({ roleLabel, navItems }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout, platform } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const currentNav = navItems.find((item) =>
    item.end
      ? location.pathname === item.to
      : location.pathname.startsWith(item.to)
  );

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="app-layout">
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark sm">
            <GraduationCapIcon size={20} />
          </div>
          <div>
            <div className="sidebar-brand-name">{platform.project || 'SkillSphere'}</div>
            <div className="sidebar-brand-sub">{roleLabel} Portal</div>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <CloseIcon size={17} />
          </button>
        </div>

        <p className="sidebar-section-label">{roleLabel} Menu</p>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setSidebarOpen(false)}
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="avatar">{getInitials(user?.name)}</div>
            <div className="sidebar-user-meta">
              <strong>{user?.name || roleLabel}</strong>
              <span>{user?.email || roleLabel}</span>
            </div>
          </div>
          <button type="button" className="logout-btn" onClick={handleLogout}>
            <LogOutIcon size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-toggle-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <MenuIcon size={20} />
            </button>
            <h2 className="topbar-title">{currentNav?.label || `${roleLabel} Dashboard`}</h2>
          </div>

          <div className="topbar-right">
            <span className="badge badge-purple role-hide-sm">{user?.role || roleLabel}</span>
            <div className="avatar sm" title={user?.name || roleLabel}>
              {getInitials(user?.name)}
            </div>
          </div>
        </header>

        {platform.announcement && (
          <div className="announcement-bar" role="note">
            <BellIcon size={16} />
            <span>{platform.announcement}</span>
          </div>
        )}

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
