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
  defaultDemoPreferences,
  loadDemoPreferences,
  loadDemoProfile,
  loadDemoTenderReferences,
  saveDemoPreferences as persistDemoPreferences,
  saveDemoProfile,
  saveDemoTenderReferences,
} from './demoWorkspaceStorage'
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
  '/dashboard/opportunities': 'Discover My Opportunities',
}
const DEMO_OWNER_ID = '__demo__'

function getDemoSavedRecords(references) {
  const savedReferences = new Set(references)
  return verifiedDemoTenders.filter((tender) => savedReferences.has(tender.reference))
}

function DashboardLayout() {
  const demoTenders = verifiedDemoTenders
  const demoLoading = false
  const demoError = ''
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [savedTenderIds, setSavedTenderIds] = useState([])
  const [savedTenderRecords, setSavedTenderRecords] = useState([])
  const [savedTenderOwnerId, setSavedTenderOwnerId] = useState(null)
  const [savedTenderMode, setSavedTenderMode] = useState('demo')
  const [savingTenderReference, setSavingTenderReference] = useState('')
  const [personalActionError, setPersonalActionError] = useState('')
  const [databaseStatus, setDatabaseStatus] = useState(null)
  const [businessProfileDraft, setBusinessProfileDraft] = useState(
    createEmptyBusinessProfile,
  )
  const [savedBusinessProfile, setSavedBusinessProfile] = useState(null)
  const [businessProfileRecord, setBusinessProfileRecord] = useState(null)
  const [businessProfileOwnerId, setBusinessProfileOwnerId] = useState(null)
  const [businessProfileMode, setBusinessProfileMode] = useState('demo')
  const [businessProfileLoadState, setBusinessProfileLoadState] = useState(null)
  const [demoPreferences, setDemoPreferences] = useState(
    () => loadDemoPreferences().value ?? defaultDemoPreferences,
  )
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
    const controller = new AbortController()
    const ownerId = user?.id ?? DEMO_OWNER_ID
    const localProfile = loadDemoProfile()
    const localTenderReferences = loadDemoTenderReferences()
    const localPreferences = loadDemoPreferences()

    if (!user || !accessToken) {
      setBusinessProfileOwnerId(DEMO_OWNER_ID)
      setBusinessProfileRecord(null)
      setBusinessProfileMode('demo')
      setBusinessProfileDraft(localProfile.value)
      setSavedBusinessProfile(localProfile.isSaved
        ? cloneBusinessProfile(localProfile.value)
        : null)
      setBusinessProfileLoadState({
        userId: DEMO_OWNER_ID,
        status: 'loaded',
        error: localProfile.error,
      })
      const demoRecords = getDemoSavedRecords(localTenderReferences.value)
      setSavedTenderOwnerId(DEMO_OWNER_ID)
      setSavedTenderMode('demo')
      setSavedTenderRecords(demoRecords)
      setSavedTenderIds(demoRecords.map((tender) => tender.reference))
      setPersonalActionError([
        localTenderReferences.error,
        localPreferences.error,
      ].filter(Boolean).join(' '))
      return () => controller.abort()
    }

    setBusinessProfileOwnerId(ownerId)
    setSavedTenderOwnerId(ownerId)
    setBusinessProfileMode('account')
    setSavedTenderMode('account')
    setPersonalActionError('')

    tenderBridgeRequest('/api/businesses', accessToken, { signal: controller.signal })
      .then(({ businesses }) => {
        const record = businesses?.[0] ?? null
        const profile = fromBusinessesTableRecord(record)
        setBusinessProfileOwnerId(ownerId)
        setBusinessProfileRecord(record)
        setBusinessProfileMode('account')
        setBusinessProfileDraft(profile)
        setSavedBusinessProfile(record ? cloneBusinessProfile(profile) : null)
        setBusinessProfileLoadState({ userId: ownerId, status: 'loaded', error: '' })
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          const fallback = loadDemoProfile()
          setBusinessProfileOwnerId(ownerId)
          setBusinessProfileRecord(null)
          setBusinessProfileMode('demo')
          setBusinessProfileDraft(fallback.value)
          setSavedBusinessProfile(fallback.isSaved
            ? cloneBusinessProfile(fallback.value)
            : null)
          setBusinessProfileLoadState({
            userId: ownerId,
            status: 'demo',
            error: [
              `Account profile unavailable: ${error.message}`,
              fallback.error,
            ].filter(Boolean).join(' '),
          })
        }
      })

    tenderBridgeRequest('/api/saved/tenders', accessToken, { signal: controller.signal })
      .then(({ tenders }) => {
        const records = Array.isArray(tenders) ? tenders : []
        setSavedTenderOwnerId(ownerId)
        setSavedTenderMode('account')
        setSavedTenderRecords(records)
        setSavedTenderIds(records.map((tender) => tender.reference).filter(Boolean))
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          const fallback = loadDemoTenderReferences()
          const records = getDemoSavedRecords(fallback.value)
          setSavedTenderOwnerId(ownerId)
          setSavedTenderMode('demo')
          setSavedTenderRecords(records)
          setSavedTenderIds(records.map((tender) => tender.reference))
          setPersonalActionError([
            `Account saved tenders unavailable: ${error.message} Showing browser demo saves.`,
            fallback.error,
          ].filter(Boolean).join(' '))
        }
      })

    return () => controller.abort()
  }, [session?.access_token, user, user?.id])

  const toggleSavedTender = async (tender) => {
    const identity = {
      source_portal: tender.sourcePortal,
      official_tender_reference: tender.reference,
    }
    if (!identity.source_portal || !identity.official_tender_reference) {
      setPersonalActionError('This tender is missing its official identity and cannot be saved.')
      return
    }

    const ownerId = user?.id ?? DEMO_OWNER_ID
    const hasSaved = savedTenderOwnerId === ownerId
      && savedTenderIds.includes(tender.reference)
    setSavingTenderReference(tender.reference)
    setPersonalActionError('')
    try {
      if (!user || savedTenderMode === 'demo') {
        const nextReferences = hasSaved
          ? savedTenderIds.filter((reference) => reference !== tender.reference)
          : [...savedTenderIds, tender.reference]
        const saved = saveDemoTenderReferences(nextReferences)
        if (saved.error) throw new Error(saved.error)
        const records = getDemoSavedRecords(nextReferences)
        setSavedTenderOwnerId(ownerId)
        setSavedTenderMode('demo')
        setSavedTenderIds(records.map((record) => record.reference))
        setSavedTenderRecords(records)
        return
      }
      if (!session?.access_token) {
        navigate('/login', { state: { from: location } })
        return
      }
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
          savedTenderOwnerId === ownerId && current.includes(tender.reference)
            ? current
            : [...(savedTenderOwnerId === ownerId ? current : []), tender.reference],
        )
        setSavedTenderOwnerId(ownerId)
        setSavedTenderMode('account')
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
    if (!user || businessProfileMode === 'demo') {
      const saved = saveDemoProfile(profile)
      if (saved.error) throw new Error(saved.error)
      const normalizedProfile = cloneBusinessProfile(profile)
      setBusinessProfileOwnerId(user?.id ?? DEMO_OWNER_ID)
      setBusinessProfileRecord(null)
      setBusinessProfileMode('demo')
      setBusinessProfileDraft(normalizedProfile)
      setSavedBusinessProfile(cloneBusinessProfile(normalizedProfile))
      setBusinessProfileLoadState({
        userId: user?.id ?? DEMO_OWNER_ID,
        status: 'loaded',
        error: '',
      })
      return { mode: 'demo' }
    }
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
    setBusinessProfileMode('account')
    return { mode: 'account', record }
  }

  const cancelBusinessProfile = () => {
    const ownerId = user?.id ?? DEMO_OWNER_ID
    setBusinessProfileDraft(
      cloneBusinessProfile(
        businessProfileOwnerId === ownerId
          ? savedBusinessProfile ?? createEmptyBusinessProfile()
          : createEmptyBusinessProfile(),
      ),
    )
  }

  const saveDemoPreferences = (preferences) => {
    const saved = persistDemoPreferences(preferences)
    if (saved.error) throw new Error(saved.error)
    setDemoPreferences({
      useProfileForSearch: preferences.useProfileForSearch === true,
      showMatchEvidence: preferences.showMatchEvidence !== false,
    })
    setPersonalActionError('')
  }

  const ownerId = user?.id ?? DEMO_OWNER_ID
  const activeProfileOwner = businessProfileOwnerId === ownerId
  const activeTenderOwner = savedTenderOwnerId === ownerId
  const businessProfileLoading = businessProfileLoadState?.userId !== ownerId
  const businessProfileError = businessProfileLoadState?.userId === ownerId
    ? businessProfileLoadState?.error ?? ''
    : ''

  const databaseMessage =
    pathname === '/dashboard/profile'
      ? businessProfileMode === 'demo'
      ? 'Demo business profile is editable and stored in this browser only. Do not enter real registration or tax identifiers.'
      : 'Your business profile is loaded and saved through the authenticated backend; Supabase database access is checked below.'
      : databaseStatus?.database === 'schema_unavailable'
        ? 'Supabase tender tables are unavailable (PGRST205). Showing local verified GeM seed records; no records have been inserted into Supabase.'
        : databaseStatus?.status === 'connected'
            ? 'Read-only demo using verified GeM seed records.'
          : databaseStatus?.status === 'not_configured'
              ? 'Supabase is not configured. Showing local verified GeM seed records.'
            : databaseStatus?.status === 'backend_unavailable'
                ? 'Backend is unavailable. Showing frontend-bundled GeM seed records; Param 2 search needs the backend.'
            : databaseStatus
                    ? 'Supabase connection is unavailable. Showing frontend-bundled GeM seed records.'
                    : 'Checking Supabase connectivity. Showing frontend-bundled GeM seed records.'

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
              businessProfileMode,
              databaseStatus,
              demoPreferences,
              demoError,
              demoLoading,
              demoTenders,
              businessProfileDraft: activeProfileOwner
                ? businessProfileDraft
                : createEmptyBusinessProfile(),
              cancelBusinessProfile,
              saveBusinessProfile,
              saveDemoPreferences,
              savedTenderMode,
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
