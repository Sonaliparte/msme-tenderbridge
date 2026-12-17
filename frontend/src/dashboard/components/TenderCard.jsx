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

function TenderCard({
  tender,
  isSaved = false,
  isSaving = false,
  onToggleSave,
  showSave = true,
  showMatchEvidence = true,
}) {
  const [detailsOpen, setDetailsOpen] = useState(false)
  const unavailable = 'Not listed in source'
  const verificationLabel =
    tender.verificationStatus === 'verified_official_document'
      ? 'Official document verified'
      : 'Source verification unavailable'
  const sourceRecordLabel =
    tender.isDemoData === true ? 'demo seed record' : 'database tender record'

  return (
    <>
      <article className="tender-card">
        <div className="tender-card-heading">
          <div className="tender-card-main">
            <span className="tender-sample-label">
              {tender.sourcePortal || 'Official source'} · {sourceRecordLabel}
            </span>
            <h3>{tender.title}</h3>
            <p className="tender-organization">{tender.buyer || unavailable}</p>
            <p className="tender-source-verification">
              {verificationLabel}
              {tender.verificationDate ? ` · Verified ${tender.verificationDate}` : ''}
            </p>
          </div>
          {typeof tender.similarity === 'number' && (
            <span className="semantic-badge">
              Relevance {tender.similarity.toFixed(3)}
            </span>
          )}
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
            {showSave && (
              <Button
                aria-pressed={isSaved}
                disabled={isSaving}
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
                {isSaving ? 'Saving…' : isSaved ? 'Saved' : 'Save Tender'}
              </Button>
            )}
          </div>
        </div>
        {showMatchEvidence && tender.matchReasons?.length > 0 && (
          <section aria-label="Tender matching evidence" className="tender-match-evidence">
            <strong>Matching evidence from the tender</strong>
            <p>
              Relevance ranks meaning; these source excerpts help explain what to review.
              They are not an eligibility decision.
            </p>
            <ul>
              {tender.matchReasons.map((reason, index) => (
                <li key={`${reason.sourceType}-${index}`}>
                  <span>{reason.sourceType}: </span>
                  <q>{reason.text}</q>
                  {reason.matchedTerms?.length > 0 && (
                    <small>Shared text: {reason.matchedTerms.join(', ')}</small>
                  )}
                  {reason.matchedTerms?.length === 0 && (
                    <small>No exact shared words; this may be a cross-language semantic match.</small>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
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
                {tender.sourcePortal || 'Official source'} · {sourceRecordLabel}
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
                <dt>Source PDF</dt>
                <dd>{tender.sourceDocumentFilename || unavailable}</dd>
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
            <section aria-label="Extracted requirements" className="modal-requirements">
              <h3>Extracted requirements</h3>
              <p>
                These are extracted tender details, not an eligibility decision.
              </p>
              {tender.requirements?.length ? (
                <ul>
                  {tender.requirements.map((requirement, index) => (
                    <li
                      key={[
                        requirement.source_document_id,
                        requirement.clause_reference ?? index,
                        requirement.requirement_scope,
                        requirement.requirement_type,
                      ].join(':')}
                    >
                      <strong>{requirement.description}</strong>
                      <div>Type: {requirement.requirement_type || unavailable}</div>
                      {requirement.clause_reference && (
                        <div>Clause: {requirement.clause_reference}</div>
                      )}
                      {requirement.requirement_scope && (
                        <div>Scope: {requirement.requirement_scope}</div>
                      )}
                      {(requirement.required_value || requirement.unit) && (
                        <div>
                          Value: {[requirement.required_value, requirement.unit]
                            .filter(Boolean)
                            .join(' ')}
                        </div>
                      )}
                      <div>
                        Mandatory: {typeof requirement.is_mandatory === 'boolean'
                          ? requirement.is_mandatory ? 'Yes' : 'No'
                          : 'Not stated'}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No structured requirements were extracted for this record.</p>
              )}
            </section>
            {tender.missingDetails?.length > 0 && (
              <section aria-label="Missing source details" className="modal-requirements">
                <h3>Source details not available in the PDF</h3>
                <ul>
                  {tender.missingDetails.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>
              </section>
            )}
            <p className="modal-disclaimer">
              {tender.isDemoData === true
                ? 'This is a demo seed record extracted from an official GeM document.'
                : 'This tender record comes from the application database.'}
              {' '}Review the linked official source before acting on this record.
            </p>
          </section>
        </div>
      )}
    </>
  )
}

export default TenderCard
