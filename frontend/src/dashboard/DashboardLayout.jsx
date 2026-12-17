import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import DashboardHeader from './components/DashboardHeader'
import Sidebar from './components/Sidebar'
import { useAuth } from '../auth/useAuth'
import {
  cloneBusinessProfile,
  createEmptyBusinessProfile,
  toBusinessesTableDraft,
} from './profile/businessProfileModel'

const pageTitles = {
  '/dashboard': 'Overview',
  '/dashboard/tenders': 'Find Tenders',
  '/dashboard/saved': 'Saved Tenders',
  '/dashboard/eligibility': 'Eligibility Checker',
  '/dashboard/schemes': 'Government Schemes',
  '/dashboard/profile': 'Business Profile',
  '/dashboard/settings': 'Settings',
}

function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [savedTenderIds, setSavedTenderIds] = useState([])
  const [demoTenders, setDemoTenders] = useState([])
  const [demoLoading, setDemoLoading] = useState(true)
  const [demoError, setDemoError] = useState('')
  const [databaseStatus, setDatabaseStatus] = useState(null)
  const [businessProfileDraft, setBusinessProfileDraft] = useState(
    createEmptyBusinessProfile,
  )
  const [savedBusinessProfile, setSavedBusinessProfile] = useState(null)
  const location = useLocation()
  const navigate = useNavigate()
  const { pathname } = location
  const { user } = useAuth()

  useEffect(() => {
    const controller = new AbortController()

    fetch('/api/demo/tenders', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Tender seed endpoint is unavailable')
        const payload = await response.json()
        if (payload.isDemoData !== true || !Array.isArray(payload.tenders)) {
          throw new Error('Tender seed response is invalid')
        }
        return payload.tenders
      })
      .then(setDemoTenders)
      .catch(() => {
        if (!controller.signal.aborted) {
          setDemoError(
            'Verified seed tenders could not be loaded. Check that the backend is running.',
          )
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setDemoLoading(false)
      })

    fetch('/api/health', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Health endpoint is unavailable')
        const payload = await response.json()
        if (payload.server !== 'ok' || !payload.supabase) {
          throw new Error('Health response is invalid')
        }
        return payload.supabase
      })
      .then(setDatabaseStatus)
      .catch(() => {
        if (!controller.signal.aborted) {
          setDatabaseStatus({ status: 'unavailable', database: 'unavailable' })
        }
      })

    return () => controller.abort()
  }, [])

  const toggleSavedTender = (tenderId) => {
    if (!user) {
      navigate('/login', { state: { from: location } })
      return
    }
    setSavedTenderIds((currentIds) =>
      currentIds.includes(tenderId)
        ? currentIds.filter((id) => id !== tenderId)
        : [...currentIds, tenderId],
    )
  }

  const closeSidebar = () => setSidebarOpen(false)

  const saveBusinessProfile = (profile) => {
    const savedProfile = cloneBusinessProfile(profile)
    const tableDraft = toBusinessesTableDraft(savedProfile)
    setSavedBusinessProfile(savedProfile)
    return tableDraft
  }

  const cancelBusinessProfile = () => {
    setBusinessProfileDraft(
      cloneBusinessProfile(savedBusinessProfile ?? createEmptyBusinessProfile()),
    )
  }

  const databaseMessage =
    pathname === '/dashboard/profile'
      ? 'Profile entries stay in page memory for this browser session; no server or local storage is used.'
      : databaseStatus?.database === 'schema_unavailable'
        ? 'Supabase tender tables are unavailable (PGRST205). Showing local verified GeM seed records; no records have been inserted into Supabase. Live status is unverified.'
        : databaseStatus?.status === 'connected'
          ? 'Read-only demo using verified GeM seed records. Current tender status has not been independently checked.'
          : databaseStatus?.status === 'not_configured'
            ? 'Supabase is not configured. Showing local verified GeM seed records; current tender status is unverified.'
            : databaseStatus
              ? 'Supabase connection is unavailable. Showing local verified GeM seed records; current tender status is unverified.'
              : 'Checking Supabase connectivity. Showing local verified GeM seed records; current tender status is unverified.'

  return (
    <div className="dashboard-shell">
      {sidebarOpen && (
        <button
          aria-label="Close dashboard navigation"
          className="dashboard-sidebar-backdrop"
          onClick={closeSidebar}
          type="button"
        />
      )}
      <Sidebar isOpen={sidebarOpen} onNavigate={closeSidebar} />
      <div className="dashboard-main">
        <DashboardHeader
          onMenuClick={() => setSidebarOpen(true)}
          title={pageTitles[pathname] ?? 'Dashboard'}
        />
        <main className="dashboard-content">
          <div
            className="sample-data-banner"
            role={
              !databaseStatus
                ? 'status'
                : databaseStatus.status === 'connected'
                  ? 'note'
                  : 'alert'
            }
          >
            <span aria-hidden="true" />
            {databaseMessage}
          </div>
          <Outlet
            context={{
              savedTenderIds,
              databaseStatus,
              demoError,
              demoLoading,
              demoTenders,
              businessProfileDraft,
              cancelBusinessProfile,
              saveBusinessProfile,
              savedBusinessProfile,
              setBusinessProfileDraft,
              toggleSavedTender,
            }}
          />
        </main>
      </div>
    </div>
  )
}

export default DashboardLayout
