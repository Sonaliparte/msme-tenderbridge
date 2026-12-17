import { Bookmark, Search } from 'lucide-react'
import { useOutletContext } from 'react-router-dom'
import Button from '../../components/Button'
import TenderCard from '../components/TenderCard'

function SavedTendersPage() {
  const {
    personalActionError,
    savedTenderRecords,
    savingTenderReference,
    toggleSavedTender,
  } = useOutletContext()

  return (
    <div className="dashboard-page">
      <section className="dashboard-page-intro">
        <span className="dashboard-eyebrow">Your shortlist</span>
        <h2>Saved Tenders</h2>
        <p>
          Keep tenders from your database shortlist together while you decide what to review.
        </p>
      </section>
      {personalActionError && (
        <p className="form-feedback form-feedback--error" role="alert">
          {personalActionError}
        </p>
      )}
      {savedTenderRecords.length ? (
        <>
          <div className="saved-session-note">
            Saved tenders are associated with your authenticated account.
          </div>
          <div className="tender-list">
            {savedTenderRecords.map((tender) => (
              <TenderCard
                isSaved
                isSaving={savingTenderReference === tender.reference}
                key={tender.id}
                onToggleSave={() => toggleSavedTender(tender)}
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
            Save a tender from the opportunity list to see it here. Your saved list
            is loaded from your authenticated account.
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
