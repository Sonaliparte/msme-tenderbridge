import { ArrowRight, ClipboardCheck } from 'lucide-react'
import Button from '../../components/Button'

function DashboardPlaceholderPage({ icon: Icon = ClipboardCheck, eyebrow, title, description, action }) {
  return (
    <div className="dashboard-page">
      <section className="dashboard-page-intro">
        <span className="dashboard-eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        <p>{description}</p>
      </section>
      <div className="dashboard-placeholder-card">
        <span className="placeholder-icon">
          <Icon aria-hidden="true" />
        </span>
        <span className="sample-chip">Preview page</span>
        <h3>{title} is being prepared</h3>
        <p>
          This area is a UI placeholder. It is not connected to an account, database,
          or live tender information.
        </p>
        <Button to={action?.to ?? '/dashboard'}>
          {action?.label ?? 'Back to Overview'}
          <ArrowRight aria-hidden="true" size={16} />
        </Button>
      </div>
    </div>
  )
}

export default DashboardPlaceholderPage
