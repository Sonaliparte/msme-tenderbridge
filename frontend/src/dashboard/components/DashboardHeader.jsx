import { useState } from 'react'
import { Bell, ChevronDown, LogIn, LogOut, Menu, UserRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'

function DashboardHeader({ title, onMenuClick }) {
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const { loading, signOut, user } = useAuth()
  const navigate = useNavigate()
  const accountLabel = user?.email || (loading ? 'Loading account…' : 'Public demo')

  const closePopovers = () => {
    setNotificationsOpen(false)
    setProfileOpen(false)
  }

  const handleSignOut = async () => {
    setSigningOut(true)
    setSignOutError('')
    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch (error) {
      setSignOutError(error.message || 'Unable to sign out. Please try again.')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <header className="dashboard-header">
      <div className="dashboard-header-title">
        <button
          aria-label="Open dashboard navigation"
          className="dashboard-menu-toggle"
          onClick={onMenuClick}
          type="button"
        >
          <Menu aria-hidden="true" />
        </button>
        <div>
          <h1>{title}</h1>
          <p>Read-only GeM demo</p>
        </div>
      </div>
      <div className="dashboard-header-actions">
        <div className="header-popover-wrap">
          <button
            aria-expanded={notificationsOpen}
            aria-label="Notifications"
            className="dashboard-icon-button"
            onClick={() => {
              setNotificationsOpen((open) => !open)
              setProfileOpen(false)
            }}
            type="button"
          >
            <Bell aria-hidden="true" />
          </button>
          {notificationsOpen && (
            <div className="header-popover notifications-popover">
              <strong>Notifications</strong>
              <p>Notifications are not enabled in the read-only demo.</p>
            </div>
          )}
        </div>
        <div className="header-popover-wrap">
          <button
            aria-expanded={profileOpen}
            aria-label="Business owner menu"
            className="dashboard-user-button"
            onClick={() => {
              setProfileOpen((open) => !open)
              setNotificationsOpen(false)
            }}
            type="button"
          >
            <span className="dashboard-avatar">
              <UserRound aria-hidden="true" />
            </span>
            <span className="dashboard-user-copy">
              <strong>{accountLabel}</strong>
              <small>{user ? 'Account' : 'Read-only access'}</small>
            </span>
            <ChevronDown aria-hidden="true" className="dashboard-user-chevron" />
          </button>
          {profileOpen && (
            <div className="header-popover profile-popover">
              {user ? (
                <>
                  <Link onClick={closePopovers} to="/dashboard/profile">
                    Business Profile
                  </Link>
                  <Link onClick={closePopovers} to="/dashboard/settings">
                    Settings
                  </Link>
                  <button
                    className="profile-popover-action"
                    disabled={signingOut}
                    onClick={handleSignOut}
                    type="button"
                  >
                    <LogOut aria-hidden="true" size={15} />
                    {signingOut ? 'Signing out…' : 'Sign out'}
                  </button>
                </>
              ) : (
                <>
                  <Link onClick={closePopovers} to="/login">
                    <LogIn aria-hidden="true" size={15} />
                    Sign in
                  </Link>
                  <Link onClick={closePopovers} to="/register">
                    Create an account
                  </Link>
                </>
              )}
              {signOutError && <p role="alert">{signOutError}</p>}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default DashboardHeader
