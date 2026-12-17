import {
  ArrowRight,
  Bookmark,
  Building2,
  CalendarDays,
  Check,
  ClipboardCheck,
  Factory,
  Globe2,
  Landmark,
  Languages,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import Button from '../components/Button'
import Section from '../components/Section'

const challenges = [
  {
    icon: Search,
    title: 'Discovery takes too long',
    copy: 'Relevant opportunities can be difficult to spot across many portals and notices.',
  },
  {
    icon: Languages,
    title: 'Language gets in the way',
    copy: 'The language of a business description may differ from the language of a tender.',
  },
  {
    icon: ClipboardCheck,
    title: 'Requirements are complex',
    copy: 'Important eligibility details are often spread across long documents.',
  },
  {
    icon: Landmark,
    title: 'Scheme information is scattered',
    copy: 'Manufacturers need a clearer way to explore relevant public support schemes.',
  },
]

const features = [
  {
    icon: Languages,
    number: '01',
    title: 'Multilingual Tender Discovery',
    copy: 'Search for opportunities by describing what you make in any of 22 languages total, including English.',
  },
  {
    icon: Sparkles,
    number: '02',
    title: 'Smart Business-to-Tender Matching',
    copy: 'Find tenders whose meaning and requirements are relevant to your business profile.',
  },
  {
    icon: ShieldCheck,
    number: '03',
    title: 'Eligibility Gap Checker',
    copy: 'Review key tender requirements alongside your business information before applying.',
  },
  {
    icon: Landmark,
    number: '04',
    title: 'Government Scheme Discovery',
    copy: 'Explore scheme information in one place and follow official sources for details.',
  },
]

const steps = [
  {
    title: 'Describe your business',
    copy: 'Add your products, capabilities, location, and experience.',
  },
  {
    title: 'Discover opportunities',
    copy: 'Find relevant tenders and schemes with meaning-based search.',
  },
  {
    title: 'Check requirements',
    copy: 'Review eligibility criteria and identify details to verify.',
  },
  {
    title: 'Explore and save',
    copy: 'Keep useful opportunities close while you plan your next move.',
  },
]

function OpportunityPreview() {
  return (
    <div className="preview-wrap">
      <div aria-hidden="true" className="preview-glow" />
      <div aria-label="Illustrative TenderBridge dashboard preview" className="product-preview">
        <div className="preview-topbar">
          <div className="preview-brand">
            <span className="preview-brand-mark">
              <ArrowRight aria-hidden="true" />
            </span>
            TenderBridge
          </div>
          <span className="preview-label">Illustrative sample</span>
        </div>
        <div className="preview-body">
          <aside aria-hidden="true" className="preview-sidebar">
            <span className="preview-side-icon preview-side-icon--active">
              <Search />
            </span>
            <span className="preview-side-icon">
              <Bookmark />
            </span>
            <span className="preview-side-icon">
              <Building2 />
            </span>
          </aside>
          <div className="preview-content">
            <div className="preview-heading-row">
              <div>
                <p className="preview-kicker">Opportunity discovery</p>
                <h2 className="preview-title">Find your next opportunity</h2>
              </div>
              <span className="preview-label">Sample interface</span>
            </div>
            <div className="preview-search">
              <Search aria-hidden="true" />
              <span>Industrial water pump manufacturer</span>
            </div>
            <div className="preview-filters">
              <span className="preview-filter">Tenders</span>
              <span className="preview-filter">Maharashtra</span>
              <span className="preview-filter">Relevant to my business</span>
            </div>
            <div className="preview-section-label">
              <span>Example opportunity cards</span>
              <span>Sample data only</span>
            </div>
            <article className="sample-opportunity">
              <div className="sample-opportunity-top">
                <h3 className="sample-opportunity-title">
                  Industrial pumping equipment
                </h3>
                <span className="sample-tag">Illustrative</span>
              </div>
              <div className="sample-opportunity-meta">
                <span>
                  <MapPin aria-hidden="true" />
                  Maharashtra
                </span>
                <span>
                  <CalendarDays aria-hidden="true" />
                  Example notice
                </span>
              </div>
            </article>
            <article className="sample-opportunity">
              <div className="sample-opportunity-top">
                <h3 className="sample-opportunity-title">
                  Water infrastructure components
                </h3>
                <span className="sample-tag">Illustrative</span>
              </div>
              <div className="sample-opportunity-meta">
                <span>
                  <Factory aria-hidden="true" />
                  Manufacturing
                </span>
                <span>
                  <Check aria-hidden="true" />
                  Example match
                </span>
              </div>
            </article>
            <p className="preview-footnote">
              These cards are illustrative examples, not live tenders or official notices.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

function HomePage() {
  return (
    <>
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="hero-eyebrow">
              <span aria-hidden="true" className="hero-eyebrow-dot" />
              Built for India&apos;s manufacturers
            </span>
            <p className="hero-tagline">
              Describe your business. Discover your opportunities.
            </p>
            <h1 className="hero-title">
              Find the Right Government Opportunities for Your{' '}
              <span className="hero-title-highlight">Business.</span>
            </h1>
            <p className="hero-description">
              Discover relevant tenders and government schemes using multilingual
              semantic search built for Indian MSMEs.
            </p>
            <div className="hero-actions">
              <Button to="/dashboard/tenders">
                Explore Opportunities
                <ArrowRight aria-hidden="true" size={17} />
              </Button>
              <Button to="/#how-it-works" variant="secondary">
                How It Works
              </Button>
            </div>
            <div aria-label="Platform capabilities" className="hero-proof">
              <span className="hero-proof-item">
                <Check aria-hidden="true" />
                22 languages total, including English
              </span>
              <span className="hero-proof-item">
                <Check aria-hidden="true" />
                Tenders and schemes
              </span>
            </div>
          </div>
          <OpportunityPreview />
        </div>
      </section>

      <Section
        className="value-section"
        description="TenderBridge is designed to make the search for public opportunities clearer and more manageable."
        eyebrow="A clearer way forward"
        title="Finding the opportunity shouldn't be the hardest part."
      >
        <div className="value-grid">
          {challenges.map(({ icon: Icon, title, copy }) => (
            <article className="value-card" key={title}>
              <span className="icon-box">
                <Icon aria-hidden="true" />
              </span>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section
        className="features-section"
        description="A practical toolkit to help manufacturers move from business description to a more informed opportunity search."
        eyebrow="Made for MSMEs"
        id="features"
        title="Everything you need to search with confidence."
      >
        <div className="feature-grid">
          {features.map(({ icon: Icon, number, title, copy }) => (
            <article className="feature-card" key={title}>
              <span className="feature-card-number">{number}</span>
              <span className="icon-box">
                <Icon aria-hidden="true" />
              </span>
              <h3>{title}</h3>
              <p>{copy}</p>
              <Button className="feature-link" to="/dashboard/tenders" variant="ghost">
                Explore the platform
                <ArrowRight aria-hidden="true" />
              </Button>
            </article>
          ))}
        </div>
      </Section>

      <Section
        className="steps-section"
        description="Move from what you make to opportunities worth a closer look."
        eyebrow="How it works"
        id="how-it-works"
        title="Four steps from profile to possibility."
      >
        <div className="steps-grid">
          {steps.map(({ title, copy }, index) => (
            <article className="step-card" key={title}>
              <span className="step-number">0{index + 1}</span>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section className="param-section" id="param2">
        <div className="param-panel">
          <div className="param-copy">
            <span className="section-kicker">Powered by Param 2 Embedding</span>
            <h2 className="section-title">
              Search by meaning, across languages.
            </h2>
            <p className="param-description">
              Param 2 Embedding helps TenderBridge compare the meaning of a
              manufacturer&apos;s description with tender and scheme information
              across 22 languages total, including English.
            </p>
            <div className="param-note">
              <ShieldCheck aria-hidden="true" />
              <span>
                Semantic matching helps with discovery. It does not translate
                documents or make legal decisions about eligibility.
              </span>
            </div>
          </div>
          <div
            aria-label="Descriptions across 22 languages total, including English, connected through semantic matching"
            className="language-visual"
            role="img"
          >
            <div aria-hidden="true" className="language-orbit" />
            <div aria-hidden="true" className="language-center">
              <Globe2 />
            </div>
            <div className="language-chip language-chip--indian">
              <Languages aria-hidden="true" size={15} />
              22 languages total
              <span>Including English</span>
            </div>
            <div className="language-chip language-chip--english">
              <Languages aria-hidden="true" size={15} />
              Shared meaning
              <span>Across languages</span>
            </div>
            <div className="language-chip language-chip--meaning">
              <Languages aria-hidden="true" size={15} />
              Semantic match
              <span>Across languages</span>
            </div>
          </div>
        </div>
      </Section>

      <section className="final-cta">
        <div className="container">
          <div className="cta-panel">
            <div>
              <h2>Your Next Business Opportunity Starts Here.</h2>
              <p>
                Describe what you make. Start exploring a clearer path to public
                opportunities.
              </p>
            </div>
            <Button to="/dashboard/tenders">
              Explore Demo
              <ArrowRight aria-hidden="true" size={17} />
            </Button>
          </div>
        </div>
      </section>
    </>
  )
}

export default HomePage
