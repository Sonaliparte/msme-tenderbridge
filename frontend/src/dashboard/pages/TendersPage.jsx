import { useMemo, useState } from 'react'
import { Search, SlidersHorizontal } from 'lucide-react'
import { useOutletContext } from 'react-router-dom'
import TenderCard from '../components/TenderCard'

function TendersPage() {
  const [query, setQuery] = useState('')
  const {
    demoError,
    demoLoading,
    demoTenders,
    savedTenderIds,
    toggleSavedTender,
  } = useOutletContext()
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
          Their current live status is unverified.
        </p>
      </section>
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
              isSaved={savedTenderIds.includes(tender.id)}
              key={tender.id}
              onToggleSave={() => toggleSavedTender(tender.id)}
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
