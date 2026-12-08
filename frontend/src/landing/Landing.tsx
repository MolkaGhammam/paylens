import { ArrowRight } from 'lucide-react'
import LanguageSwitcher from '../components/LanguageSwitcher'
import { useI18n } from '../i18n'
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
  const { t } = useI18n()
  return (
    <section className="auth-intro" aria-label={t('landing.about')}>
      {notice && <p className="auth-session-message" role="status">{notice}</p>}

      <header className="auth-header">
        <div className="auth-brand"><BrandMark /><span>PayLens</span></div>
        <nav className="landing-nav" aria-label={t('landing.nav.label')}>
          <a href="#pay-demo">{t('landing.nav.howItWorks')}</a>
          <a href="#audiences">{t('landing.nav.forYou')}</a>
          <a href="#trust">{t('landing.nav.about')}</a>
        </nav>
        <LanguageSwitcher className="landing-languages" />
        <button className="auth-login-button" type="button" onClick={onLogin}>
          {t('landing.login')} <ArrowRight size={16} aria-hidden="true" />
        </button>
      </header>

      <div className="auth-message" id="landing-content" tabIndex={-1}>
        <span className="auth-kicker">{t('landing.kicker')}</span>
        <h1>
          <span className="headline-first">{t('landing.headlineFirst')}</span>
          <br />
          <em>{t('landing.headlineSecond')}</em>
        </h1>
        <p>{t('landing.intro')}</p>
        <a className="demo-link" href="#pay-demo">{t('landing.exploreExample')} <ArrowRight size={16} /></a>
        <HeroPreview />
      </div>

      <PayWalkthrough />
      <AudiencePreview />
      <TrustStrip />

      <footer className="landing-footer" role="contentinfo">
        <span className="footer-brand">{t('landing.footer.brand')}</span>
        <p>{t('landing.footer.note')}</p>
        {GITHUB_URL && <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">GitHub</a>}
      </footer>
    </section>
  )
}
