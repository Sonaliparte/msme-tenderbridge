import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Search,
} from 'lucide-react'
import { Link, useOutletContext } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import MetricCard from '../components/MetricCard'
import TenderCard from '../components/TenderCard'

const quickActions = [
  {
    label: 'Update Business Profile',
    detail: 'Account feature',
    to: '/dashboard/profile',
    icon: Building2,
  },
  {
    label: 'Find New Tenders',
    detail: 'Browse the verified GeM seed records',
    to: '/dashboard/tenders',
    icon: Search,
  },
  {
    label: 'Check Eligibility',
    detail: 'Account feature',
    to: '/dashboard/eligibility',
    icon: ClipboardCheck,
  },
]

function DashboardOverviewPage() {
  const { user } = useAuth()
  const visibleQuickActions = user
    ? quickActions
    : quickActions.filter(({ to }) => to === '/dashboard/tenders')
  const {
    demoError,
    demoLoading,
    demoTenders,
    personalActionError,
    savedTenderIds,
    savingTenderReference,
    toggleSavedTender,
  } = useOutletContext()
  const verifiedDocuments = demoTenders.filter(
    (tender) => tender.verificationStatus === 'verified_official_document',
  ).length
  const metrics = [
    {
      label: 'GeM seed records',
      value: demoTenders.length,
      note: 'Local records; not a live feed',
      icon: 'tenders',
      tone: 'blue',
    },
    {
      label: 'Source documents verified',
      value: verifiedDocuments,
      note: 'Document verification only',
      icon: 'profile',
      tone: 'green',
    },
    {
      label: 'Live status checks',
      value: 0,
      note: 'Current tender status unverified',
      icon: 'schemes',
      tone: 'amber',
    },
    {
      label: 'Saved tenders',
      value: savedTenderIds.length,
      note: user ? 'Saved to your account' : 'Sign in to save tenders',
      icon: 'saved',
      tone: 'purple',
    },
  ]

  return (
    <div className="dashboard-page">
      <section className="dashboard-welcome">
        <div>
          <span className="dashboard-eyebrow">Public read-only demo</span>
          <h2>Government tender records</h2>
          <p>
            Browse source-verified GeM documents. Current open or closed status
            has not been independently checked.
          </p>
        </div>
        <span className="illustrative-badge">
          <CheckCircle2 aria-hidden="true" />
          Live status unverified
        </span>
      </section>

      <section aria-label="Seed data summary" className="metrics-grid">
        {metrics.map((metric) => (
          <MetricCard key={metric.label} {...metric} />
        ))}
      </section>
      {personalActionError && (
        <p className="form-feedback form-feedback--error" role="alert">
          {personalActionError}
        </p>
      )}

      <div className="dashboard-overview-grid">
        <div className="dashboard-primary-column">
          <section aria-labelledby="recommended-tenders-heading">
            <div className="dashboard-section-heading">
              <div>
                <span className="panel-kicker">From the verified local seed</span>
                <h2 id="recommended-tenders-heading">GeM Tender Records</h2>
              </div>
              <Link className="dashboard-text-link" to="/dashboard/tenders">
                View all
                <ArrowRight aria-hidden="true" />
              </Link>
            </div>
            {demoLoading ? (
              <p role="status">Loading verified GeM seed records…</p>
            ) : demoError ? (
              <div className="dashboard-empty-state" role="alert">
                <h3>Seed records are unavailable</h3>
                <p>{demoError}</p>
              </div>
            ) : (
              <div className="tender-list">
                {demoTenders.map((tender) => (
                  <TenderCard
                    isSaved={savedTenderIds.includes(tender.reference)}
                    isSaving={savingTenderReference === tender.reference}
                    key={tender.id}
                    onToggleSave={() => toggleSavedTender(tender)}
                    showSave={Boolean(user)}
                    tender={tender}
                  />
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="dashboard-side-column">
          <section aria-labelledby="business-profile-heading" className="profile-card">
            <div className="profile-card-heading">
              <div>
                <span className="panel-kicker">Personal actions</span>
                <h2 id="business-profile-heading">Business Profile</h2>
              </div>
            </div>
            <p className="profile-completion-help">
              {user
                ? 'Manage your business details and personalized features.'
                : 'Sign in to manage your profile and saved tenders. Public tender browsing remains available.'}
            </p>
            <Link
              className="profile-complete-button"
              to={user ? '/dashboard/profile' : '/dashboard/tenders'}
            >
              {user ? 'Manage Business Profile' : 'Browse Tenders'}
              <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </section>
          <section aria-labelledby="quick-actions-heading" className="quick-actions-card">
            <div className="dashboard-section-heading dashboard-section-heading--compact">
              <div>
                <span className="panel-kicker">Shortcuts</span>
                <h2 id="quick-actions-heading">Quick Actions</h2>
              </div>
            </div>
            <div className="quick-actions-list">
              {visibleQuickActions.map(({ label, detail, to, icon: Icon }) => (
                <Link className="quick-action" key={to} to={to}>
                  <span className="quick-action-icon">
                    <Icon aria-hidden="true" />
                  </span>
                  <span className="quick-action-copy">
                    <strong>{label}</strong>
                    <small>{detail}</small>
                  </span>
                  <ArrowRight aria-hidden="true" className="quick-action-arrow" />
                </Link>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}

export default DashboardOverviewPage
