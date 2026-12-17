import { useState } from 'react'
import { Save, Settings } from 'lucide-react'
import { useOutletContext } from 'react-router-dom'
import Button from '../../components/Button'

function SettingsPage() {
  const { demoPreferences, saveDemoPreferences } = useOutletContext()
  const [draft, setDraft] = useState(demoPreferences)
  const [feedback, setFeedback] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSave = () => {
    setSaving(true)
    try {
      saveDemoPreferences(draft)
      setFeedback('Demo preferences saved in this browser.')
    } catch (error) {
      setFeedback(error.message || 'Demo preferences could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="dashboard-page">
      <section className="dashboard-page-intro">
        <span className="dashboard-eyebrow">Demo preferences</span>
        <h2>Settings</h2>
        <p>These preferences are saved only in this browser and do not change account settings.</p>
      </section>
      <section aria-label="Demo search preferences" className="quick-actions-card">
        <div className="dashboard-section-heading dashboard-section-heading--compact">
          <div>
            <span className="panel-kicker">Search experience</span>
            <h2>Personalize the demo</h2>
          </div>
          <Settings aria-hidden="true" />
        </div>
        <label className="certification-option">
          <input
            checked={draft.useProfileForSearch}
            onChange={(event) => setDraft((current) => ({
              ...current,
              useProfileForSearch: event.target.checked,
            }))}
            type="checkbox"
          />
          <span className="custom-checkbox" />
          <span>Use my saved demo business profile in Param 2 searches by default</span>
        </label>
        <label className="certification-option">
          <input
            checked={draft.showMatchEvidence}
            onChange={(event) => setDraft((current) => ({
              ...current,
              showMatchEvidence: event.target.checked,
            }))}
            type="checkbox"
          />
          <span className="custom-checkbox" />
          <span>Show tender source evidence with semantic search results</span>
        </label>
        {feedback && (
          <p aria-live="polite" className="form-feedback" role="status">
            {feedback}
          </p>
        )}
        <Button disabled={saving} onClick={handleSave} type="button">
          <Save aria-hidden="true" size={16} />
          {saving ? 'Saving…' : 'Save Demo Preferences'}
        </Button>
      </section>
    </div>
  )
}

export default SettingsPage
