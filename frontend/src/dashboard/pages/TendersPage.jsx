import { useMemo, useState } from 'react'
import { Search, SlidersHorizontal } from 'lucide-react'
import { Link, useOutletContext } from 'react-router-dom'
import Button from '../../components/Button'
import { searchDemoTenders } from '../../api/tenderBridgeApi'
import { buildStructuredProfileQuery } from '../profile/businessProfileModel'
import TenderCard from '../components/TenderCard'

function TendersPage() {
  const [query, setQuery] = useState('')
  const [semanticQuery, setSemanticQuery] = useState('')
  const [semanticResults, setSemanticResults] = useState(null)
  const [semanticLoading, setSemanticLoading] = useState(false)
  const [semanticError, setSemanticError] = useState('')
  const {
    demoError,
    demoLoading,
    demoTenders,
    personalActionError,
    savedTenderIds,
    savingTenderReference,
    savedBusinessProfile,
    demoPreferences,
    toggleSavedTender,
  } = useOutletContext()
  const [useSavedProfileOverride, setUseSavedProfileOverride] = useState(null)
  const useSavedProfile = useSavedProfileOverride
    ?? (demoPreferences.useProfileForSearch && Boolean(savedBusinessProfile))

  const handleSemanticSearch = async (event) => {
    event.preventDefault()
    const searchText = useSavedProfile
      ? buildStructuredProfileQuery(savedBusinessProfile, semanticQuery)
      : semanticQuery.trim()
    if (!searchText) {
      setSemanticError('Enter a business description or product query to search.')
      return
    }

    setSemanticLoading(true)
    setSemanticError('')
    try {
      const payload = await searchDemoTenders(searchText, { limit: 5 })
      setSemanticResults(payload.results)
    } catch (error) {
      setSemanticError(error.message)
      setSemanticResults(null)
    } finally {
      setSemanticLoading(false)
    }
  }

  const filteredTenders = useMemo(() => {
    const searchTerm = query.trim().toLowerCase()
    if (!searchTerm) return demoTenders

    return demoTenders.filter((tender) =>
      [
        tender.title,
        tender.buyer,
        tender.reference,
        tender.location,
        tender.category,
      ]
        .join(' ')
        .toLowerCase()
        .includes(searchTerm),
    )
  }, [query, demoTenders])

  return (
    <div className="dashboard-page">
      <section className="dashboard-page-intro">
        <span className="dashboard-eyebrow">Opportunity discovery</span>
        <h2>Find Tenders</h2>
        <p>
          Search the five GeM tender records included for this read-only demo.
        </p>
      </section>
      <section aria-labelledby="semantic-search-heading" className="quick-actions-card">
        <div className="dashboard-section-heading dashboard-section-heading--compact">
          <div>
            <span className="panel-kicker">Param 2 semantic discovery</span>
            <h2 id="semantic-search-heading">Search by business meaning</h2>
          </div>
        </div>
        <p>
          Compare a query in any of 22 languages total, including English, against
          the five verified seed tenders using BharatGen Param 2. You can optionally
          include the structured fields from your saved business profile. First
          search may take longer while tender embeddings are cached on the backend.
        </p>
        {savedBusinessProfile ? (
          <label className="certification-option">
            <input
              checked={useSavedProfile}
              onChange={(event) => setUseSavedProfileOverride(event.target.checked)}
              type="checkbox"
            />
            <span className="custom-checkbox" />
            <span>Use my saved business profile (products, specifications, materials, capabilities, services, and locations)</span>
          </label>
        ) : (
          <p className="profile-completion-help">
            Want profile-based search? <Link to="/dashboard/profile">Create and save a demo business profile</Link>.
          </p>
        )}
        <form className="tender-search-toolbar" onSubmit={handleSemanticSearch}>
          <label className="dashboard-search-field">
            <Search aria-hidden="true" />
            <span className="sr-only">Describe your business or product for semantic search</span>
            <input
              maxLength={10000}
              onChange={(event) => setSemanticQuery(event.target.value)}
              placeholder={useSavedProfile
                ? 'Optional: add a specific product or tender query'
                : 'Describe what you make or supply'}
              value={semanticQuery}
            />
          </label>
          <Button disabled={semanticLoading} type="submit">
            {semanticLoading ? 'Searching…' : 'Search with Param 2'}
          </Button>
        </form>
        {semanticError && (
          <p className="form-feedback form-feedback--error" role="alert">
            {semanticError}
          </p>
        )}
        {semanticLoading && <p role="status">Searching with Param 2…</p>}
        {semanticResults && (
          <section aria-label="Semantic tender search results">
            <div className="dashboard-section-heading">
              <h3>Verified seed tender matches</h3>
              <span className="results-preview-label">
                {semanticResults.length} {semanticResults.length === 1 ? 'match' : 'matches'}
              </span>
            </div>
            <p className="profile-completion-help">
              Cosine similarity ranks textual relevance only; it does not establish eligibility.
            </p>
            {semanticResults.length ? (
              <div className="tender-list">
                {semanticResults.map((tender) => (
                  <TenderCard
                    isSaved={savedTenderIds.includes(tender.reference)}
                    isSaving={savingTenderReference === tender.reference}
                    key={tender.id}
                    onToggleSave={() => toggleSavedTender(tender)}
                    showMatchEvidence={demoPreferences.showMatchEvidence}
                    tender={tender}
                  />
                ))}
              </div>
            ) : (
              <div className="dashboard-empty-state">
                <h3>No demo tenders matched</h3>
                <p>No tenders were returned for this search.</p>
              </div>
            )}
          </section>
        )}
      </section>
      {personalActionError && (
        <p className="form-feedback form-feedback--error" role="alert">
          {personalActionError}
        </p>
      )}
      <div className="tender-search-toolbar">
        <label className="dashboard-search-field">
          <Search aria-hidden="true" />
          <span className="sr-only">Search GeM tender records</span>
          <input
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search title, category, location, or reference"
            type="search"
            value={query}
          />
        </label>
        <span className="results-preview-label">
          <SlidersHorizontal aria-hidden="true" />
          {filteredTenders.length} {filteredTenders.length === 1 ? 'record' : 'records'}
        </span>
      </div>
      {demoLoading ? (
        <p role="status">Loading verified GeM seed records…</p>
      ) : demoError ? (
        <div className="dashboard-empty-state" role="alert">
          <h3>Seed records are unavailable</h3>
          <p>{demoError}</p>
        </div>
      ) : filteredTenders.length ? (
        <div className="tender-list">
          {filteredTenders.map((tender) => (
            <TenderCard
              isSaved={savedTenderIds.includes(tender.reference)}
              isSaving={savingTenderReference === tender.reference}
              key={tender.id}
              onToggleSave={() => toggleSavedTender(tender)}
              tender={tender}
            />
          ))}
        </div>
      ) : (
        <div className="dashboard-empty-state">
          <span className="empty-state-icon">
            <Search aria-hidden="true" />
          </span>
          <h3>No matching tender records</h3>
          <p>Try a different title, location, category, or reference.</p>
        </div>
      )}
    </div>
  )
}

export default TendersPage
