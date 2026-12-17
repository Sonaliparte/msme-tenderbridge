import { useState } from 'react'
import { ArrowUpRight, Landmark, X } from 'lucide-react'
import Button from '../../components/Button'

function SchemeCard({ scheme }) {
  const [detailsOpen, setDetailsOpen] = useState(false)

  return (
    <>
      <article className="scheme-card">
        <div className="scheme-card-top">
          <span className="scheme-icon">
            <Landmark aria-hidden="true" />
          </span>
          <span className="scheme-sample-label">Sample scheme</span>
        </div>
        <span className="scheme-category">{scheme.category}</span>
        <h3>{scheme.name}</h3>
        <p>{scheme.description}</p>
        <Button
          className="scheme-details-button"
          onClick={() => setDetailsOpen(true)}
          size="small"
          type="button"
          variant="ghost"
        >
          View Details
          <ArrowUpRight aria-hidden="true" size={15} />
        </Button>
      </article>
      {detailsOpen && (
        <div className="dashboard-modal-backdrop">
          <section
            aria-labelledby={`scheme-title-${scheme.id}`}
            aria-modal="true"
            className="dashboard-modal"
            role="dialog"
          >
            <div className="modal-heading">
              <span className="scheme-sample-label">Illustrative sample scheme</span>
              <button
                aria-label="Close scheme details"
                className="icon-button"
                onClick={() => setDetailsOpen(false)}
                type="button"
              >
                <X aria-hidden="true" />
              </button>
            </div>
            <span className="scheme-category">{scheme.category}</span>
            <h2 id={`scheme-title-${scheme.id}`}>{scheme.name}</h2>
            <p className="modal-description">{scheme.description}</p>
            <p className="modal-disclaimer">
              This is illustrative content, not an official scheme listing. No
              benefits, amounts, or eligibility are asserted. Verify current
              information with the relevant official source.
            </p>
          </section>
        </div>
      )}
    </>
  )
}

export default SchemeCard
