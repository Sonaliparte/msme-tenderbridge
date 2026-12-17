import { ArrowLeft } from 'lucide-react'
import Button from '../components/Button'

function NotFoundPage() {
  return (
    <section className="placeholder-page">
      <div className="container">
        <div className="placeholder-card">
          <span className="section-kicker">Page not found</span>
          <h1>That link leads nowhere.</h1>
          <p>The page may have moved, or it may not be part of this preview.</p>
          <Button to="/">
            <ArrowLeft aria-hidden="true" size={16} />
            Return home
          </Button>
        </div>
      </div>
    </section>
  )
}

export default NotFoundPage
