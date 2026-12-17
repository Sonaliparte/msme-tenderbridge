import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Search,
} from 'lucide-react'
import { Link, useOutletContext } from 'react-router-dom'
import MetricCard from '../components/MetricCard'
import TenderCard from '../components/TenderCard'

const quickActions = [
  {
    label: 'Update Business Profile',
    detail: 'Sign in to manage your business details',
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
    detail: 'Sign in to review requirements',
    to: '/dashboard/eligibility',
    icon: ClipboardCheck,
  },
]

function DashboardOverviewPage() {
  const {
    demoError,
    demoLoading,
    demoTenders,
    savedTenderIds,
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
      label: 'Saved this session',
      value: savedTenderIds.length,
      note: 'Not persisted between sessions',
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
                    isSaved={savedTenderIds.includes(tender.id)}
                    key={tender.id}
                    onToggleSave={() => toggleSavedTender(tender.id)}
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
              Sign in to manage a business profile and use personalized features.
            </p>
            <Link className="profile-complete-button" to="/dashboard/profile">
              Manage Business Profile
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
              {quickActions.map(({ label, detail, to, icon: Icon }) => (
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
