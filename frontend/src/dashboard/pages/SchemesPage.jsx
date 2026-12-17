function SchemesPage() {
  return (
    <div className="dashboard-page">
      <section className="dashboard-page-intro">
        <span className="dashboard-eyebrow">Scheme discovery</span>
        <h2>Government Schemes</h2>
        <p>
          Verified scheme information will appear here when an official dataset is
          connected.
        </p>
      </section>
      <div className="dashboard-empty-state" role="status">
        <h3>No verified scheme records are connected</h3>
        <p>
          This demo does not have an official scheme dataset available yet. No
          illustrative scheme cards are shown as real opportunities.
        </p>
      </div>
    </div>
  )
}

export default SchemesPage
