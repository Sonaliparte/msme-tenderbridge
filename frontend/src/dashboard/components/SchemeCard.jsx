import { ArrowUpRight, Landmark } from 'lucide-react'

function SchemeCard({ scheme }) {
  return (
    <article className="scheme-card">
      <div className="scheme-card-top">
        <span className="scheme-icon">
          <Landmark aria-hidden="true" />
        </span>
        <span className="scheme-sample-label">Demo directory entry</span>
      </div>
      <span className="scheme-category">{scheme.category}</span>
      <h3>{scheme.name}</h3>
      <p>{scheme.description}</p>
      <a
        className="btn btn-ghost btn-small scheme-details-button"
        href={scheme.sourceUrl}
        rel="noreferrer"
        target="_blank"
      >
        Check official scheme directory
        <ArrowUpRight aria-hidden="true" size={15} />
      </a>
    </article>
  )
}

export default SchemeCard
