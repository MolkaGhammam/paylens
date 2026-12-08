import { ArrowRight } from 'lucide-react'
import { GITHUB_URL } from '../siteConfig'
import AudiencePreview from './AudiencePreview'
import HeroPreview from './HeroPreview'
import PayWalkthrough from './PayWalkthrough'
import TrustStrip from './TrustStrip'

type Props = {
  notice: string
  onLogin: () => void
}

function BrandMark() {
  return (
    <span className="auth-logo" aria-hidden="true">
      <svg viewBox="0 0 40 40" fill="none">
        <path d="M8 29V11h10c5.5 0 9 3 9 7.5S23.5 26 18 26h-4" />
        <path d="M20 16h12v13H20z" />
        <path d="m23 24 3-3 3 3" />
      </svg>
    </span>
  )
}

export default function Landing({ notice, onLogin }: Props) {
  return (
    <section className="auth-intro" aria-label="About PayLens">
      {notice && <p className="auth-session-message" role="status">{notice}</p>}

      <header className="auth-header">
        <div className="auth-brand"><BrandMark /><span>PayLens</span></div>
        <nav className="landing-nav" aria-label="Landing page">
          <a href="#pay-demo">How it works</a>
          <a href="#audiences">For you</a>
          <a href="#trust">About</a>
        </nav>
        <button className="auth-login-button" type="button" onClick={onLogin}>
          Log in <span aria-hidden="true">&rarr;</span>
        </button>
      </header>

      <div className="auth-message" id="landing-content" tabIndex={-1}>
        <span className="auth-kicker">A CLEARER VIEW OF YOUR PAY</span>
        <h1><span className="headline-first">Your pay,</span><br /><em>made clear.</em></h1>
        <p>Every payslip tells a story. Get a clearer picture of the numbers behind yours.</p>
        <a className="demo-link" href="#pay-demo">Explore an example <ArrowRight size={16} /></a>
        <HeroPreview />
      </div>

      <PayWalkthrough />
      <AudiencePreview />
      <TrustStrip />

      <footer className="landing-footer" role="contentinfo">
        <span className="footer-brand">PAYLENS &middot; BEYOND THE NUMBERS</span>
        <p>Portfolio project. All data is fictional. Not payroll or legal advice.</p>
        {GITHUB_URL && <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">GitHub</a>}
      </footer>
    </section>
  )
}
