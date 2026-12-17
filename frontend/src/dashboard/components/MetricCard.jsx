import {
  BookmarkCheck,
  Building2,
  FileSearch,
  Landmark,
} from 'lucide-react'

const metricIcons = {
  tenders: FileSearch,
  saved: BookmarkCheck,
  schemes: Landmark,
  profile: Building2,
}

function MetricCard({ label, value, note, icon, tone }) {
  const Icon = metricIcons[icon]

  return (
    <article className="metric-card">
      <div className="metric-card-top">
        <span className={`metric-icon metric-icon--${tone}`}>
          <Icon aria-hidden="true" />
        </span>
        <span className="sample-chip">Seed</span>
      </div>
      <p className="metric-value">{value}</p>
      <h2 className="metric-label">{label}</h2>
      <p className="metric-note">{note}</p>
    </article>
  )
}

export default MetricCard
