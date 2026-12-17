import { Link } from 'react-router-dom'

function BrandLogo({ to = '/', className = '' }) {
  return (
    <Link
      aria-label="TenderBridge — Describe your business. Discover your opportunities."
      className={`brand brand-logo-link ${className}`.trim()}
      to={to}
    >
      <img
        alt="TenderBridge — Describe your business. Discover your opportunities."
        className="brand-logo-image"
        src="/tenderbridge-logo.png"
      />
    </Link>
  )
}

export default BrandLogo
