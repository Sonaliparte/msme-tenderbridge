import {
  Bookmark,
  Building2,
  ClipboardCheck,
  LayoutDashboard,
  Landmark,
  Search,
  Settings,
  Sparkles,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import BrandLogo from '../../components/BrandLogo'

const primaryLinks = [
  { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, end: true },
  { label: 'Find Tenders', to: '/dashboard/tenders', icon: Search },
  { label: 'Discover Opportunities', to: '/dashboard/opportunities', icon: Sparkles },
  { label: 'Saved Tenders', to: '/dashboard/saved', icon: Bookmark },
  {
    label: 'Eligibility Checker',
    to: '/dashboard/eligibility',
    icon: ClipboardCheck,
  },
  { label: 'Government Schemes', to: '/dashboard/schemes', icon: Landmark },
]

const workspaceLinks = [
  { label: 'Business Profile', to: '/dashboard/profile', icon: Building2 },
  { label: 'Settings', to: '/dashboard/settings', icon: Settings },
]

function NavigationGroup({ links, onNavigate }) {
  return links.map(({ label, to, icon: Icon, end }) => (
    <NavLink
      className={({ isActive }) =>
        `dashboard-nav-link${isActive ? ' dashboard-nav-link--active' : ''}`
      }
      end={end}
      key={to}
      onClick={onNavigate}
      to={to}
    >
      <Icon aria-hidden="true" />
      <span>{label}</span>
    </NavLink>
  ))
}

function Sidebar({ isOpen, onNavigate }) {
  return (
    <aside
      aria-label="Dashboard sidebar"
      className={`dashboard-sidebar${isOpen ? ' dashboard-sidebar--open' : ''}`}
    >
      <div className="dashboard-sidebar-brand">
        <BrandLogo className="dashboard-brand-logo" to="/dashboard" />
        <span className="workspace-chip">MSME WORKSPACE</span>
      </div>
      <nav aria-label="Dashboard navigation" className="dashboard-sidebar-nav">
        <p className="sidebar-group-label">Workspace</p>
        <NavigationGroup links={primaryLinks} onNavigate={onNavigate} />
        <p className="sidebar-group-label sidebar-group-label--spaced">Profile & Settings</p>
        <NavigationGroup links={workspaceLinks} onNavigate={onNavigate} />
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-preview-note">
          <span className="sidebar-preview-dot" />
          <span>Preview mode · sample data</span>
        </div>
        <p>TenderBridge helps manufacturers explore public opportunities.</p>
      </div>
    </aside>
  )
}

export default Sidebar
