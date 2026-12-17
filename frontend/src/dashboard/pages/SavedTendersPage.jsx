import { Bookmark, Search } from 'lucide-react'
import { useOutletContext } from 'react-router-dom'
import Button from '../../components/Button'
import TenderCard from '../components/TenderCard'

function SavedTendersPage() {
  const {
    personalActionError,
    savedTenderRecords,
    savedTenderMode,
    savingTenderReference,
    toggleSavedTender,
  } = useOutletContext()

  return (
    <div className="dashboard-page">
      <section className="dashboard-page-intro">
        <span className="dashboard-eyebrow">
          {savedTenderMode === 'account' ? 'Your account shortlist' : 'Browser demo shortlist'}
        </span>
        <h2>Saved Tenders</h2>
        <p>
          {savedTenderMode === 'account'
            ? 'Keep account-saved tenders together while you decide what to review.'
            : 'Save demo tenders locally in this browser. They are not added to a user account or database.'}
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
            {savedTenderMode === 'account'
              ? 'Saved tenders are associated with your authenticated account.'
              : 'These are local demo saves from the verified seed records.'}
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
            {savedTenderMode === 'account'
              ? 'Save a tender from the opportunity list to add it to your account shortlist.'
              : 'Save a demo tender from the opportunity list to keep it in this browser.'}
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
