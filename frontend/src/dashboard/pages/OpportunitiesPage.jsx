import { useEffect, useState } from 'react'
import { ArrowRight, Landmark, RefreshCw } from 'lucide-react'
import { Link, useOutletContext } from 'react-router-dom'
import Button from '../../components/Button'
import { searchDemoTenders } from '../../api/tenderBridgeApi'
import { buildStructuredProfileQuery } from '../profile/businessProfileModel'
import { assessTenderRequirements } from '../opportunities/tenderRequirementAssessment'
import TenderCard from '../components/TenderCard'

function RequirementAssessment({ profile, tender }) {
  const requirements = assessTenderRequirements(profile, tender.requirements)
  if (!requirements.length) {
    return (
      <section className="opportunity-requirements">
        <h4>Requirement comparison</h4>
        <p>No structured requirements are available in this tender source record.</p>
      </section>
    )
  }

  return (
    <section aria-label={`Requirement comparison for ${tender.reference}`} className="opportunity-requirements">
      <h4>Requirement comparison</h4>
      <p className="profile-completion-help">
        A profile comparison only; it is not an eligibility decision or verification of supporting documents.
      </p>
      <ul>
        {requirements.map((requirement) => (
          <li key={requirement.id}>
            <div className="opportunity-requirement-heading">
              <span className={`requirement-status-badge requirement-status-badge--${requirement.status.toLowerCase().replaceAll(' ', '-')}`}>
                {requirement.status}
              </span>
              {requirement.mandatory === true && <small>Source marks mandatory</small>}
            </div>
            <strong>{requirement.description}</strong>
            {(requirement.requiredValue || requirement.unit) && (
              <span className="opportunity-requirement-value">
                Source value: {[requirement.requiredValue, requirement.unit].filter(Boolean).join(' ')}
              </span>
            )}
            <p>{requirement.explanation}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

function OpportunitiesPage() {
  const {
    businessProfileError,
    businessProfileLoading,
    businessProfileMode,
    savedBusinessProfile,
    savedTenderIds,
    savingTenderReference,
    toggleSavedTender,
  } = useOutletContext()
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [searchState, setSearchState] = useState({
    requestKey: '',
    status: 'idle',
    results: [],
    error: '',
  })
  const profileQuery = savedBusinessProfile
    ? buildStructuredProfileQuery(savedBusinessProfile)
    : ''
  const profileSnapshot = savedBusinessProfile
    ? JSON.stringify(savedBusinessProfile)
    : ''
  const requestKey = JSON.stringify([profileSnapshot, refreshVersion])

  useEffect(() => {
    if (businessProfileLoading) return undefined
    if (!savedBusinessProfile || !profileQuery) {
      return undefined
    }

    let active = true
    searchDemoTenders(profileQuery, { limit: 5 })
      .then(({ results }) => {
        if (active) setSearchState({
          requestKey,
          status: 'ready',
          results,
          error: '',
        })
      })
      .catch((error) => {
        if (active) {
          setSearchState({
            requestKey,
            status: 'error',
            results: [],
            error: error.message,
          })
        }
      })
    return () => {
      active = false
    }
  }, [businessProfileLoading, profileQuery, profileSnapshot, refreshVersion, requestKey, savedBusinessProfile])

  const hasSavedProfile = Boolean(savedBusinessProfile)
  const currentSearchState = searchState.requestKey === requestKey
    ? searchState
    : { status: 'loading', results: [], error: '' }
  const searchLoading = businessProfileLoading
    || (hasSavedProfile && Boolean(profileQuery) && currentSearchState.status === 'loading')

  return (
    <div className="dashboard-page">
      <section className="dashboard-page-intro">
        <span className="dashboard-eyebrow">Personalized opportunity discovery</span>
        <h2>Discover My Opportunities</h2>
        <p>
          Param 2 compares your saved profile with the five verified GeM seed records.
        </p>
      </section>

      {businessProfileError && (
        <p className="form-feedback" role="status">{businessProfileError}</p>
      )}

      {!businessProfileLoading && !hasSavedProfile ? (
        <div className="dashboard-empty-state">
          <h3>Save a business profile to get recommendations</h3>
          <p>Profile-based matching uses your products, industry, materials, capabilities, services, and description.</p>
          <Button to="/dashboard/profile">
            Complete Business Profile
            <ArrowRight aria-hidden="true" size={16} />
          </Button>
        </div>
      ) : (
        <>
          <section aria-labelledby="personalized-tenders-heading" className="quick-actions-card">
            <div className="dashboard-section-heading">
              <div>
                <span className="panel-kicker">
                  {businessProfileMode === 'demo' ? 'Browser-saved demo profile' : 'Saved business profile'}
                </span>
                <h3 id="personalized-tenders-heading">Tender recommendations</h3>
              </div>
              <Button
                disabled={searchLoading}
                onClick={() => setRefreshVersion((version) => version + 1)}
                type="button"
                variant="secondary"
              >
                <RefreshCw aria-hidden="true" size={16} />
                Refresh Recommendations
              </Button>
            </div>
            <p className="profile-completion-help">
              The query is built from the saved profile and sent to the existing backend Param 2 search endpoint.
              Relevance scores rank textual similarity; they do not prove eligibility.
            </p>
            {searchLoading ? (
              <p role="status">Searching the verified seed records with Param 2…</p>
            ) : !profileQuery ? (
              <div className="dashboard-empty-state">
                <h4>More profile details are needed</h4>
                <p>Add product, manufacturing, service, or business-description details before searching.</p>
                <Button to="/dashboard/profile">Update Business Profile</Button>
              </div>
            ) : currentSearchState.status === 'error' ? (
              <div className="dashboard-empty-state" role="alert">
                <h4>Recommendations could not be refreshed</h4>
                <p>{currentSearchState.error}</p>
                <Button
                  onClick={() => setRefreshVersion((version) => version + 1)}
                  type="button"
                >
                  Retry Param 2 Search
                </Button>
              </div>
            ) : currentSearchState.status === 'ready' && currentSearchState.results.length ? (
              <div className="opportunity-results">
                {currentSearchState.results.map((tender) => (
                  <article className="opportunity-result" key={tender.id}>
                    <TenderCard
                      isSaved={savedTenderIds.includes(tender.reference)}
                      isSaving={savingTenderReference === tender.reference}
                      onToggleSave={() => toggleSavedTender(tender)}
                      tender={tender}
                    />
                    <RequirementAssessment profile={savedBusinessProfile} tender={tender} />
                  </article>
                ))}
              </div>
            ) : currentSearchState.status === 'ready' ? (
              <div className="dashboard-empty-state">
                <h4>No tender matches were returned</h4>
                <p>The existing Param 2 search returned no results for this profile.</p>
              </div>
            ) : (
              <p role="status">Loading the saved profile…</p>
            )}
          </section>

          <section aria-labelledby="scheme-recommendations-heading" className="quick-actions-card">
            <div className="dashboard-section-heading">
              <div>
                <span className="panel-kicker">Verified records only</span>
                <h3 id="scheme-recommendations-heading">Government scheme recommendations</h3>
              </div>
              <Landmark aria-hidden="true" />
            </div>
            <div className="dashboard-empty-state" role="status">
              <h4>No scheme recommendations are currently available</h4>
              <p>
                No verified government scheme records are connected, so TenderBridge cannot
                recommend schemes or determine scheme eligibility.
              </p>
            </div>
          </section>
        </>
      )}
      <p className="profile-completion-help">
        Changed your business details? <Link to="/dashboard/profile">Save the updated profile</Link>, then refresh recommendations.
      </p>
    </div>
  )
}

export default OpportunitiesPage
