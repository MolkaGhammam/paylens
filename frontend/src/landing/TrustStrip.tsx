import { Database, KeyRound, ListChecks, LockKeyhole, ScanSearch, UserRoundCheck } from 'lucide-react'
import { useI18n } from '../i18n'

const items = [
  { id: 'tokens', icon: KeyRound },
  { id: 'passwords', icon: LockKeyhole },
  { id: 'roles', icon: UserRoundCheck },
  { id: 'migrations', icon: Database },
  { id: 'tests', icon: ListChecks },
  { id: 'secrets', icon: ScanSearch },
]

export default function TrustStrip() {
  const { t } = useI18n()
  return (
    <section className="trust-section" id="trust" aria-labelledby="trust-heading">
      <div className="trust-heading">
        <span className="how-eyebrow">{t('landing.trust.eyebrow')}</span>
        <h2 id="trust-heading">{t('landing.trust.title')}</h2>
        <p>{t('landing.trust.intro')}</p>
      </div>
      <ul className="trust-list">
        {items.map(({ id, icon: Icon }) => (
          <li key={id}>
            <span className="trust-icon"><Icon size={19} aria-hidden="true" /></span>
            <div>
              <h3>{t(`landing.trust.${id}.title`)}</h3>
              <p>{t(`landing.trust.${id}.description`)}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
