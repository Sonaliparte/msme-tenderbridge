import { Building2, MapPin, PackageCheck } from 'lucide-react'

function ProfilePreviewCard({ profile, demoMode = false }) {
  const { businessInformation, location, productsServices } = profile
  const products = productsServices.products.slice(0, 4)

  return (
    <section aria-labelledby="profile-preview-heading" className="profile-aside-card profile-preview-card">
      <div className="profile-aside-heading">
        <div>
          <span className="profile-aside-kicker">Live preview</span>
          <h2 id="profile-preview-heading">Business profile</h2>
        </div>
        <span className="profile-preview-icon">
          <Building2 aria-hidden="true" />
        </span>
      </div>
      <h3 className="profile-preview-name">
        {businessInformation.legalName || 'Your legal business name'}
      </h3>
      <p className="profile-preview-industry">
        {productsServices.industry || 'Main industry'}
        {productsServices.businessCategory
          ? ` · ${productsServices.businessCategory}`
          : ''}
      </p>
      <p className="profile-preview-location">
        <MapPin aria-hidden="true" />
        {location.city || location.state
          ? [location.city, location.state].filter(Boolean).join(', ')
          : 'Business location'}
      </p>
      <div className="profile-preview-divider" />
      <div className="profile-preview-products-heading">
        <PackageCheck aria-hidden="true" />
        <span>Products manufactured</span>
      </div>
      {products.length ? (
        <ul className="profile-preview-tags">
          {products.map((product) => <li key={product}>{product}</li>)}
          {productsServices.products.length > products.length && (
            <li>+{productsServices.products.length - products.length} more</li>
          )}
        </ul>
      ) : (
        <p className="profile-preview-empty">
          Products you add will appear here.
        </p>
      )}
      <div className="profile-preview-description">
        {profile.description || 'Your business description will appear in this preview.'}
      </div>
      <p className="profile-preview-note">
        {demoMode
          ? 'Demo profile saved in this browser only.'
          : 'This preview reflects your authenticated account profile.'}
      </p>
    </section>
  )
}

export default ProfilePreviewCard
