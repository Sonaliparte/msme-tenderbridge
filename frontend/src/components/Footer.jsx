import { Link } from 'react-router-dom'
import BrandLogo from './BrandLogo'

function Footer() {
  return (
    <footer className="footer" id="about">
      <div className="container">
        <div className="footer-main">
          <div className="footer-brand-block">
            <BrandLogo />
            <p className="footer-brand-copy">
              A clearer way for Indian manufacturers to discover relevant public
              opportunities and schemes.
            </p>
          </div>
          <div className="footer-column">
            <h3>Explore</h3>
            <div className="footer-links">
              <Link to="/#features">Features</Link>
              <Link to="/#how-it-works">How it works</Link>
              <Link to="/dashboard/tenders">Explore demo</Link>
            </div>
          </div>
          <div className="footer-column">
            <h3>Get in touch</h3>
            <div className="footer-links">
              <span>Contact details coming soon</span>
              <Link to="/dashboard">Open public demo</Link>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© TenderBridge</span>
          <span className="footer-disclaimer">
            TenderBridge is an independent discovery tool and is not affiliated
            with or endorsed by any government body. Always verify official
            notices and eligibility requirements at their source.
          </span>
        </div>
      </div>
    </footer>
  )
}

export default Footer
