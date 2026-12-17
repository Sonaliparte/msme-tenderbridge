import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import DashboardHeader from './components/DashboardHeader'
import Sidebar from './components/Sidebar'
import { useAuth } from '../auth/useAuth'
import {
  cloneBusinessProfile,
  createEmptyBusinessProfile,
  fromBusinessesTableRecord,
  toBusinessesTableDraft,
} from './profile/businessProfileModel'
import {
  publicTenderBridgeRequest,
  tenderBridgeRequest,
} from '../api/tenderBridgeApi'
import { verifiedDemoTenders } from './demoTenderData'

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
  const demoTenders = verifiedDemoTenders
  const demoLoading = false
  const demoError = ''
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [savedTenderIds, setSavedTenderIds] = useState([])
  const [savedTenderRecords, setSavedTenderRecords] = useState([])
  const [savedTenderOwnerId, setSavedTenderOwnerId] = useState(null)
  const [savingTenderReference, setSavingTenderReference] = useState('')
  const [personalActionError, setPersonalActionError] = useState('')
  const [databaseStatus, setDatabaseStatus] = useState(null)
  const [businessProfileDraft, setBusinessProfileDraft] = useState(
    createEmptyBusinessProfile,
  )
  const [savedBusinessProfile, setSavedBusinessProfile] = useState(null)
  const [businessProfileRecord, setBusinessProfileRecord] = useState(null)
  const [businessProfileOwnerId, setBusinessProfileOwnerId] = useState(null)
  const [businessProfileLoadState, setBusinessProfileLoadState] = useState(null)
  const location = useLocation()
  const navigate = useNavigate()
  const { pathname } = location
  const { session, user } = useAuth()

  useEffect(() => {
    const controller = new AbortController()

    publicTenderBridgeRequest('/api/health', { signal: controller.signal })
      .then((payload) => {
        if (payload.server !== 'ok' || !payload.supabase) {
          throw new Error('Health response is invalid')
        }
        return payload.supabase
      })
      .then(setDatabaseStatus)
      .catch(() => {
        if (!controller.signal.aborted) {
          setDatabaseStatus({ status: 'backend_unavailable', database: 'unavailable' })
        }
      })

    return () => controller.abort()
  }, [])

  useEffect(() => {
    const accessToken = session?.access_token
    if (!accessToken || !user?.id) return undefined

    const controller = new AbortController()

    tenderBridgeRequest('/api/businesses', accessToken, { signal: controller.signal })
      .then(({ businesses }) => {
        const record = businesses?.[0] ?? null
        const profile = fromBusinessesTableRecord(record)
        setBusinessProfileOwnerId(user.id)
        setBusinessProfileRecord(record)
        setBusinessProfileDraft(profile)
        setSavedBusinessProfile(record ? cloneBusinessProfile(profile) : null)
        setBusinessProfileLoadState({ userId: user.id, status: 'loaded' })
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setBusinessProfileOwnerId(user.id)
          setBusinessProfileRecord(null)
          setBusinessProfileDraft(createEmptyBusinessProfile())
          setSavedBusinessProfile(null)
          setBusinessProfileLoadState({
            userId: user.id,
            status: 'error',
            error: error.message,
          })
        }
      })

    tenderBridgeRequest('/api/saved/tenders', accessToken, { signal: controller.signal })
      .then(({ tenders }) => {
        const records = Array.isArray(tenders) ? tenders : []
        setSavedTenderOwnerId(user.id)
        setSavedTenderRecords(records)
        setSavedTenderIds(records.map((tender) => tender.reference).filter(Boolean))
      })
      .catch((error) => {
        if (!controller.signal.aborted) setPersonalActionError(error.message)
      })

    return () => controller.abort()
  }, [session?.access_token, user?.id])

  const toggleSavedTender = async (tender) => {
    if (!user || !session?.access_token) {
      navigate('/login', { state: { from: location } })
      return
    }
    const identity = {
      source_portal: tender.sourcePortal,
      official_tender_reference: tender.reference,
    }
    if (!identity.source_portal || !identity.official_tender_reference) {
      setPersonalActionError('This tender is missing its official identity and cannot be saved.')
      return
    }

    const hasSaved = savedTenderOwnerId === user.id
      && savedTenderIds.includes(tender.reference)
    setSavingTenderReference(tender.reference)
    setPersonalActionError('')
    try {
      if (hasSaved) {
        await tenderBridgeRequest('/api/saved/tenders', session.access_token, {
          method: 'DELETE',
          body: identity,
        })
        setSavedTenderIds((current) => current.filter((id) => id !== tender.reference))
        setSavedTenderRecords((current) =>
          current.filter((saved) => saved.reference !== tender.reference),
        )
      } else {
        await tenderBridgeRequest('/api/saved/tenders', session.access_token, {
          method: 'POST',
          body: identity,
        })
        setSavedTenderIds((current) =>
          savedTenderOwnerId === user.id && current.includes(tender.reference)
            ? current
            : [...(savedTenderOwnerId === user.id ? current : []), tender.reference],
        )
        setSavedTenderOwnerId(user.id)
        setSavedTenderRecords((current) =>
          current.some((saved) => saved.reference === tender.reference)
            ? current
            : [{ ...tender }, ...current],
        )
      }
    } catch (error) {
      setPersonalActionError(error.message)
    } finally {
      setSavingTenderReference('')
    }
  }

  const closeSidebar = () => setSidebarOpen(false)

  const saveBusinessProfile = async (profile) => {
    if (!session?.access_token || !user?.id) {
      navigate('/login', { state: { from: location } })
      throw new Error('Sign in to save your business profile.')
    }
    const payload = toBusinessesTableDraft(cloneBusinessProfile(profile))
    const currentRecord = businessProfileOwnerId === user?.id ? businessProfileRecord : null
    const result = currentRecord
      ? await tenderBridgeRequest(`/api/businesses/${currentRecord.id}`, session.access_token, {
        method: 'PATCH',
        body: payload,
      })
      : await tenderBridgeRequest('/api/businesses', session.access_token, {
        method: 'POST',
        body: payload,
      })
    const record = result.business
    const savedProfile = fromBusinessesTableRecord(record)
    setBusinessProfileOwnerId(user.id)
    setBusinessProfileRecord(record)
    setBusinessProfileDraft(savedProfile)
    setSavedBusinessProfile(cloneBusinessProfile(savedProfile))
    setBusinessProfileLoadState({ userId: user.id, status: 'loaded' })
    return record
  }

  const cancelBusinessProfile = () => {
    setBusinessProfileDraft(
      cloneBusinessProfile(
        businessProfileOwnerId === user?.id
          ? savedBusinessProfile ?? createEmptyBusinessProfile()
          : createEmptyBusinessProfile(),
      ),
    )
  }

  const activeProfileOwner = businessProfileOwnerId === user?.id
  const activeTenderOwner = savedTenderOwnerId === user?.id
  const businessProfileLoading = Boolean(user)
    && businessProfileLoadState?.userId !== user.id
  const businessProfileError = user
    && businessProfileLoadState?.userId === user.id
    ? businessProfileLoadState?.error ?? ''
    : ''

  const databaseMessage =
    pathname === '/dashboard/profile'
      ? user
        ? 'Your business profile is loaded and saved through the authenticated backend; Supabase database access is checked below.'
      : 'Sign in to manage your business profile. The public tender demo remains available.'
      : databaseStatus?.database === 'schema_unavailable'
        ? 'Supabase tender tables are unavailable (PGRST205). Showing local verified GeM seed records; no records have been inserted into Supabase. Live status is unverified.'
        : databaseStatus?.status === 'connected'
          ? 'Read-only demo using verified GeM seed records. Current tender status has not been independently checked.'
          : databaseStatus?.status === 'not_configured'
            ? 'Supabase is not configured. Showing local verified GeM seed records; current tender status is unverified.'
            : databaseStatus?.status === 'backend_unavailable'
              ? 'Backend is unavailable. Showing frontend-bundled GeM seed records; Param 2 search needs the backend. Current tender status is unverified.'
            : databaseStatus
                  ? 'Supabase connection is unavailable. Showing frontend-bundled GeM seed records; current tender status is unverified.'
                  : 'Checking Supabase connectivity. Showing frontend-bundled GeM seed records; current tender status is unverified.'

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
              businessProfileError,
              savedTenderIds: activeTenderOwner ? savedTenderIds : [],
              savedTenderRecords: activeTenderOwner ? savedTenderRecords : [],
              savingTenderReference,
              personalActionError,
              businessProfileLoading,
              businessProfileRecord: activeProfileOwner ? businessProfileRecord : null,
              databaseStatus,
              demoError,
              demoLoading,
              demoTenders,
              businessProfileDraft: activeProfileOwner
                ? businessProfileDraft
                : createEmptyBusinessProfile(),
              cancelBusinessProfile,
              saveBusinessProfile,
              savedBusinessProfile: activeProfileOwner ? savedBusinessProfile : null,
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
