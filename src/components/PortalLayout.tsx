import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Building2,
  CircleHelp,
  CreditCard,
  FileText,
  Gauge,
  House,
  LogOut,
  Menu,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import Brand from './Brand';
import BackendStatus from './BackendStatus';

const citizenLinks = [
  { to: '/citizen', label: 'Overview', icon: Gauge, end: true },
  { to: '/properties', label: 'Properties', icon: House },
  { to: '/payments', label: 'Payment history', icon: CreditCard },
  { to: '/complaints', label: 'Help & requests', icon: CircleHelp },
];

const adminLinks = [
  { to: '/admin', label: 'Overview', icon: Gauge, end: true },
  { to: '/properties', label: 'Properties', icon: House },
  { to: '/tax', label: 'Assessments', icon: FileText },
  { to: '/complaints', label: 'Requests', icon: CircleHelp },
];

export default function PortalLayout() {
  const { profile, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signOutError, setSignOutError] = useState('');
  const [isDark, setIsDark] = useState(() => localStorage.getItem('house-tax-theme') !== 'light');
  const navigate = useNavigate();
  const location = useLocation();
  const isAdmin = profile?.role === 'admin' || profile?.role === 'tax_officer';
  const links = isAdmin ? adminLinks : citizenLinks;
  const title = location.pathname.startsWith('/admin')
    ? 'Overview'
    : location.pathname.startsWith('/properties')
      ? 'Property records'
      : location.pathname.startsWith('/tax')
        ? 'Tax assessments'
        : location.pathname.startsWith('/payments')
          ? 'Payment history'
          : location.pathname.startsWith('/complaints')
            ? 'Help & requests'
            : 'Your overview';

  function toggleTheme() {
    const next = !isDark;
    setIsDark(next);
    localStorage.setItem('house-tax-theme', next ? 'dark' : 'light');
    document.documentElement.dataset.theme = next ? 'dark' : 'light';
  }

  async function handleSignOut() {
    try {
      await signOut();
      navigate('/');
    } catch (error) {
      setSignOutError(error instanceof Error ? error.message : 'Sign out failed.');
    }
  }

  return (
    <div className={`portal${isDark ? ' portal-dark' : ' portal-light'}`}>
      <aside className={`portal-sidebar${menuOpen ? ' is-open' : ''}`}>
        <div className="sidebar-brand">
          <Brand compact />
          <button className="icon-button mobile-menu-close" type="button" onClick={() => setMenuOpen(false)} aria-label="Close navigation">
            <X size={18} />
          </button>
        </div>
        <div className="sidebar-kicker">{isAdmin ? 'MUNICIPAL OFFICE' : 'CITIZEN PORTAL'}</div>
        <nav className="portal-nav" aria-label="Portal navigation">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={() => setMenuOpen(false)}>
              <Icon size={17} strokeWidth={1.7} />
              <span>{label}</span>
              <ArrowUpRight className="nav-indicator" size={14} />
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <BackendStatus />
          <NavLink className="back-home" to="/">
            <Building2 size={16} /> Public home
          </NavLink>
          <span className="sidebar-version">HOUSE TAX / DIGITAL CIVIC SERVICES</span>
        </div>
      </aside>

      <div className="portal-main">
        <header className="portal-topbar">
          <button className="icon-button mobile-menu-open" type="button" onClick={() => setMenuOpen(true)} aria-label="Open navigation">
            <Menu size={19} />
          </button>
          <div className="portal-breadcrumb"><span>PORTAL</span><i>/</i>{title}</div>
          <div className="portal-user-tools">
            <button className="icon-button theme-control" type="button" onClick={toggleTheme} aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}>
              {isDark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <span className="user-initials">{profile?.full_name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>
            <div className="user-copy">
              <strong>{profile?.full_name}</strong>
              <span>{isAdmin ? 'Municipal staff' : 'Verified resident'}</span>
            </div>
            <button className="icon-button logout-control" type="button" onClick={() => void handleSignOut()} aria-label="Sign out">
              <LogOut size={17} />
            </button>
          </div>
        </header>
        {signOutError && <p className="inline-alert" role="alert">{signOutError}</p>}
        <main className="portal-content"><Outlet /></main>
      </div>
      {menuOpen && <button className="sidebar-scrim" type="button" onClick={() => setMenuOpen(false)} aria-label="Close navigation overlay" />}
    </div>
  );
}
