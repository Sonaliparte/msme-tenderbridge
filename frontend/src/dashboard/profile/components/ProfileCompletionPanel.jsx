import { Check, Circle } from 'lucide-react'

function ProfileCompletionPanel({ completion }) {
  return (
    <section aria-labelledby="profile-completion-heading" className="profile-aside-card">
      <div className="profile-aside-heading">
        <div>
          <span className="profile-aside-kicker">Progress</span>
          <h2 id="profile-completion-heading">Profile completion</h2>
        </div>
        <strong className="profile-percent">{completion.percent}%</strong>
      </div>
      <div
        aria-label={`Required profile sections ${completion.percent}% complete`}
        aria-valuemax="100"
        aria-valuemin="0"
        aria-valuenow={completion.percent}
        className="profile-progress-track profile-progress-track--large"
        role="progressbar"
      >
        <span style={{ width: `${completion.percent}%` }} />
      </div>
      <p className="profile-progress-summary">
        {completion.completedRequired} of {completion.requiredCount} required sections
        complete
      </p>
      <ul className="completion-section-list">
        {completion.sections.map((section) => (
          <li key={section.key}>
            {section.complete ? (
              <Check aria-label="Complete" className="completion-check" />
            ) : section.required ? (
              <Circle aria-label="Incomplete" className="completion-pending" />
            ) : (
              <span aria-label="Optional" className="completion-optional">—</span>
            )}
            <span>{section.label}</span>
            <small>
              {section.complete
                ? 'Complete'
                : section.required
                  ? 'Needs details'
                  : 'Optional'}
            </small>
          </li>
        ))}
      </ul>
      {completion.nextStep ? (
        <div className="profile-next-step">
          <strong>Next step</strong>
          <p>{completion.nextStep}</p>
        </div>
      ) : (
        <div className="profile-next-step profile-next-step--complete">
          <strong>Required information is complete</strong>
          <p>You can still update optional details whenever you need.</p>
        </div>
      )}
    </section>
  )
}

export default ProfileCompletionPanel
