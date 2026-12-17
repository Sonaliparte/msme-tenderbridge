import { useState } from 'react'
import { Bell, LogOut, Menu, UserRound } from 'lucide-react'
import { useAuth } from '../../auth/useAuth'

function DashboardHeader({ title, onMenuClick }) {
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const { signOut, user } = useAuth()

  const handleSignOut = async () => {
    setSignOutError('')
    try {
      await signOut()
    } catch (error) {
      setSignOutError(error.message || 'Unable to sign out. Please try again.')
      setNotificationsOpen(true)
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
            }}
            type="button"
          >
            <Bell aria-hidden="true" />
          </button>
          {notificationsOpen && (
            <div
              aria-live={signOutError ? 'assertive' : undefined}
              className="header-popover notifications-popover"
              role={signOutError ? 'alert' : undefined}
            >
              <strong>{signOutError ? 'Sign out failed' : 'Notifications'}</strong>
              <p>{signOutError || 'Notifications are not enabled in the read-only demo.'}</p>
            </div>
          )}
        </div>
        <div
          aria-label={user ? 'Signed-in account' : 'Public demo access'}
          className="dashboard-user-button"
        >
          <span className="dashboard-avatar">
            <UserRound aria-hidden="true" />
          </span>
          <span className="dashboard-user-copy">
            <strong>{user ? 'Signed in' : 'Public demo'}</strong>
            <small>{user?.email || 'Read-only access'}</small>
          </span>
        </div>
        {user && (
          <button
            aria-label="Sign out"
            className="dashboard-icon-button"
            onClick={handleSignOut}
            title="Sign out"
            type="button"
          >
            <LogOut aria-hidden="true" />
          </button>
        )}
      </div>
    </header>
  )
}

export default DashboardHeader
