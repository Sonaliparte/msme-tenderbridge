import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import Button from './Button'
import BrandLogo from './BrandLogo'
import { useAuth } from '../auth/useAuth'

const links = [
  { label: 'Home', to: '/' },
  { label: 'Features', to: '/#features' },
  { label: 'How It Works', to: '/#how-it-works' },
  { label: 'About', to: '/#about' },
]

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const { user } = useAuth()
  const isAuthPage = ['/login', '/register'].includes(location.pathname)

  const closeMenu = () => setMenuOpen(false)

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <BrandLogo />
        <nav
          aria-label="Main navigation"
          className={`nav-links${menuOpen ? ' nav-links--open' : ''}`}
        >
          {links.map(({ label, to }) => (
            <Link
              aria-current={
                location.pathname === '/' && to === '/' ? 'page' : undefined
              }
              className="nav-link"
              key={label}
              onClick={closeMenu}
              to={to}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="nav-actions">
          {user ? (
            <Button size="small" to="/dashboard">
              Dashboard
            </Button>
          ) : !isAuthPage ? (
            <Button size="small" to="/login" variant="secondary">
              Sign in
            </Button>
          ) : null}
          <Button size="small" to="/dashboard/tenders">
            Explore Demo
          </Button>
        </div>
        <button
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="mobile-menu-button"
          onClick={() => setMenuOpen((isOpen) => !isOpen)}
          type="button"
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  )
}

export default Navbar
