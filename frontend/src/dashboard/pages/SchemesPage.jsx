import { sampleSchemes } from '../sampleData'
import SchemeCard from '../components/SchemeCard'

function SchemesPage() {
  return (
    <div className="dashboard-page">
      <section className="dashboard-page-intro">
        <span className="dashboard-eyebrow">Scheme discovery</span>
        <h2>Government Schemes</h2>
        <p>
          Explore how scheme information can be presented, then verify every detail
          with its official source.
        </p>
      </section>
      <div className="scheme-grid scheme-grid--page">
        {sampleSchemes.map((scheme) => (
          <SchemeCard key={scheme.id} scheme={scheme} />
        ))}
      </div>
      <p className="dashboard-footnote">
        All cards are illustrative examples. They do not represent verified scheme
        names, benefits, subsidy amounts, or eligibility criteria.
      </p>
    </div>
  )
}

export default SchemesPage
