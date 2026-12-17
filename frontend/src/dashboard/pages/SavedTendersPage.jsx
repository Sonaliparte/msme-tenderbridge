import { Bookmark, Search } from 'lucide-react'
import { useOutletContext } from 'react-router-dom'
import Button from '../../components/Button'
import TenderCard from '../components/TenderCard'

function SavedTendersPage() {
  const { demoTenders, savedTenderIds, toggleSavedTender } = useOutletContext()
  const savedTenders = demoTenders.filter((tender) =>
    savedTenderIds.includes(tender.id),
  )

  return (
    <div className="dashboard-page">
      <section className="dashboard-page-intro">
        <span className="dashboard-eyebrow">Your shortlist</span>
        <h2>Saved Tenders</h2>
        <p>
          Keep verified GeM seed records together while you decide what to review.
        </p>
      </section>
      {savedTenders.length ? (
        <>
          <div className="saved-session-note">
            Saved selections are temporary and stay only in this browser session.
          </div>
          <div className="tender-list">
            {savedTenders.map((tender) => (
              <TenderCard
                isSaved
                key={tender.id}
                onToggleSave={() => toggleSavedTender(tender.id)}
                tender={tender}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="dashboard-empty-state">
          <span className="empty-state-icon">
            <Bookmark aria-hidden="true" />
          </span>
          <h3>No tenders saved yet</h3>
          <p>
            Save a verified GeM seed record to see it here. Saved items are temporary
            in this browser session.
          </p>
          <Button to="/dashboard/tenders">
            <Search aria-hidden="true" size={16} />
            Find Tenders
          </Button>
        </div>
      )}
    </div>
  )
}

export default SavedTendersPage
