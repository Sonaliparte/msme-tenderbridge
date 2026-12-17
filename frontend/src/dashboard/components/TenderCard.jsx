import { useState } from 'react'
import {
  Bookmark,
  BookmarkCheck,
  CalendarDays,
  Hash,
  MapPin,
  X,
} from 'lucide-react'
import Button from '../../components/Button'

function TenderCard({ tender, isSaved = false, onToggleSave }) {
  const [detailsOpen, setDetailsOpen] = useState(false)
  const unavailable = 'Not listed in source'
  const verificationLabel =
    tender.verificationStatus === 'verified_official_document'
      ? 'Official document verified'
      : 'Source verification unavailable'

  return (
    <>
      <article className="tender-card">
        <div className="tender-card-heading">
          <div className="tender-card-main">
            <span className="tender-sample-label">
              {tender.sourcePortal || 'Official source'} · seed record
            </span>
            <h3>{tender.title}</h3>
            <p className="tender-organization">{tender.buyer || unavailable}</p>
            <p className="tender-source-verification">
              {verificationLabel}
              {tender.verificationDate ? ` · Verified ${tender.verificationDate}` : ''}
            </p>
          </div>
          <span className="semantic-badge">Live status unverified</span>
        </div>
        <div className="tender-metadata">
          <span>
            <Hash aria-hidden="true" />
            Ref: {tender.reference || unavailable}
          </span>
          <span>
            <MapPin aria-hidden="true" />
            {tender.location || unavailable}
          </span>
          <span>
            <CalendarDays aria-hidden="true" />
            Deadline: {tender.deadline || unavailable}
          </span>
        </div>
        <div className="tender-card-footer">
          <div>
            <span className="tender-value-label">Source document</span>
            {tender.sourceUrl ? (
              <a href={tender.sourceUrl} rel="noreferrer" target="_blank">
                Open official source
              </a>
            ) : (
              <strong>{unavailable}</strong>
            )}
          </div>
          <div className="tender-actions">
            <Button
              onClick={() => setDetailsOpen(true)}
              size="small"
              type="button"
              variant="secondary"
            >
              View Details
            </Button>
            <Button
              aria-pressed={isSaved}
              onClick={onToggleSave}
              size="small"
              type="button"
              variant={isSaved ? 'primary' : 'ghost'}
            >
              {isSaved ? (
                <BookmarkCheck aria-hidden="true" size={16} />
              ) : (
                <Bookmark aria-hidden="true" size={16} />
              )}
              {isSaved ? 'Saved' : 'Save Tender'}
            </Button>
          </div>
        </div>
      </article>
      {detailsOpen && (
        <div className="dashboard-modal-backdrop">
          <section
            aria-labelledby={`tender-title-${tender.id}`}
            aria-modal="true"
            className="dashboard-modal"
            role="dialog"
          >
            <div className="modal-heading">
              <span className="tender-sample-label">
                {tender.sourcePortal || 'Official source'} · seed record
              </span>
              <button
                aria-label="Close tender details"
                className="icon-button"
                onClick={() => setDetailsOpen(false)}
                type="button"
              >
                <X aria-hidden="true" />
              </button>
            </div>
            <h2 id={`tender-title-${tender.id}`}>{tender.title}</h2>
            <p className="modal-description">
              {tender.description || unavailable}
            </p>
            <dl className="modal-details-list">
              <div>
                <dt>Buyer / organisation</dt>
                <dd>{tender.buyer || unavailable}</dd>
              </div>
              <div>
                <dt>Reference</dt>
                <dd>{tender.reference}</dd>
              </div>
              <div>
                <dt>Location</dt>
                <dd>{tender.location || unavailable}</dd>
              </div>
              <div>
                <dt>Submission deadline</dt>
                <dd>{tender.deadline || unavailable}</dd>
              </div>
              <div>
                <dt>Product category</dt>
                <dd>{tender.category || unavailable}</dd>
              </div>
              <div>
                <dt>Source document verification</dt>
                <dd>{verificationLabel}</dd>
              </div>
              <div>
                <dt>Verified on</dt>
                <dd>{tender.verificationDate || unavailable}</dd>
              </div>
              <div>
                <dt>Current tender status</dt>
                <dd>Unverified</dd>
              </div>
              <div>
                <dt>Official source URL</dt>
                <dd>
                  {tender.sourceUrl ? (
                    <a href={tender.sourceUrl} rel="noreferrer" target="_blank">
                      Open source document
                    </a>
                  ) : (
                    unavailable
                  )}
                </dd>
              </div>
            </dl>
            <p className="modal-disclaimer">
              This is a local seed record extracted from an official GeM document.
              The document verification does not confirm whether the tender is
              currently open, closed, or cancelled. Confirm current details at the
              official source.
            </p>
          </section>
        </div>
      )}
    </>
  )
}

export default TenderCard
