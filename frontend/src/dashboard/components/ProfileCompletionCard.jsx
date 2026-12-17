import { ArrowRight, Check } from 'lucide-react'
import Button from '../../components/Button'

function ProfileCompletionCard() {
  return (
    <section aria-labelledby="business-profile-heading" className="profile-card">
      <div className="profile-card-heading">
        <div>
          <span className="panel-kicker">Sample business profile</span>
          <h2 id="business-profile-heading">Your business</h2>
        </div>
        <span className="profile-status-icon">
          <Check aria-hidden="true" />
        </span>
      </div>
      <h3 className="profile-business-name">Example Manufacturing Pvt. Ltd.</h3>
      <p className="profile-industry">Industrial Equipment</p>
      <p className="profile-location">Maharashtra, India</p>
      <div className="profile-progress-heading">
        <span>Profile completion</span>
        <strong>78% <small>sample</small></strong>
      </div>
      <div
        aria-label="Illustrative profile completion: 78 percent"
        className="profile-progress-track"
        role="img"
      >
        <span />
      </div>
      <p className="profile-completion-help">
        Add the remaining business details to strengthen your profile.
      </p>
      <Button className="profile-complete-button" to="/dashboard/profile">
        Complete Profile
        <ArrowRight aria-hidden="true" size={16} />
      </Button>
    </section>
  )
}

export default ProfileCompletionCard
