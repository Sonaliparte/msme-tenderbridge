import SchemeCard from '../components/SchemeCard'
import { demoGovernmentSchemes } from '../demoSchemeData'

function SchemesPage() {
  return (
    <div className="dashboard-page">
      <section className="dashboard-page-intro">
        <span className="dashboard-eyebrow">Demo directory · 20 schemes</span>
        <h2>Government Schemes</h2>
        <p>
          Explore 20 known government programme and scheme names in this demo directory.
          Entries are informational previews, not eligibility recommendations.
        </p>
        <p className="scheme-demo-disclaimer" role="note">
          Scheme status, benefits, dates, and eligibility can change. This demo does not
          verify your eligibility; open the official scheme directory for current details.
        </p>
      </section>
      <div aria-label="Demo government schemes" className="scheme-grid scheme-grid--page">
        {demoGovernmentSchemes.map((scheme) => (
          <SchemeCard key={scheme.id} scheme={scheme} />
        ))}
      </div>
    </div>
  )
}

export default SchemesPage
