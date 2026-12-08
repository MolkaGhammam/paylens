import { useEffect, useState } from 'react'
import { ChartNoAxesCombined, Sparkles } from 'lucide-react'
import { demoPay, formatDemoAmount } from '../demoPay'
import { useI18n } from '../i18n'

const COUNT_UP_MS = 1200
const netShare = `${demoPay.net * 100 / demoPay.gross}%`

function prefersReducedMotion() {
  return typeof window.matchMedia !== 'function'
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function HeroPayAmount() {
  const { moneyStyle } = useI18n()
  const [amount, setAmount] = useState(() => (prefersReducedMotion() ? demoPay.net : 0))

  useEffect(() => {
    const media = typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null
    if (!media || media.matches) return

    let frame = 0
    let start: number | null = null
    function animate(time: number) {
      start ??= time
      const progress = Math.min((time - start) / COUNT_UP_MS, 1)
      const eased = 1 - (1 - progress) ** 3
      setAmount(progress === 1 ? demoPay.net : Math.floor(demoPay.net * eased))
      if (progress < 1) frame = window.requestAnimationFrame(animate)
    }
    function onMotionChange() {
      if (!media?.matches) return
      window.cancelAnimationFrame(frame)
      setAmount(demoPay.net)
    }

    frame = window.requestAnimationFrame(animate)
    media.addEventListener('change', onMotionChange)
    return () => {
      window.cancelAnimationFrame(frame)
      media.removeEventListener('change', onMotionChange)
    }
  }, [])

  return (
    <strong data-testid="hero-net-amount" aria-label={formatDemoAmount(demoPay.net, moneyStyle)}>
      {formatDemoAmount(amount, moneyStyle)}
    </strong>
  )
}

function HeroPayBar() {
  const { t, moneyStyle } = useI18n()
  const [active, setActive] = useState<'net' | 'deductions' | null>(null)
  const segment = (part: 'net' | 'deductions') => ({
    'aria-describedby': active === part ? 'hero-pay-tooltip' : undefined,
    onFocus: () => setActive(part),
    onBlur: () => setActive(null),
    onMouseEnter: () => setActive(part),
    onMouseLeave: () => setActive(null),
  })

  return (
    <div className="hero-bar-wrap">
      <div className="pay-preview-bar" aria-label={t('landing.hero.distribution')}>
        <button type="button" aria-label={t('landing.hero.takeHome')} style={{ width: netShare }} {...segment('net')} />
        <button type="button" aria-label={t('landing.hero.deductions')} {...segment('deductions')} />
      </div>
      {active && (
        <span className="hero-bar-tooltip" id="hero-pay-tooltip" role="tooltip">
          {active === 'net'
            ? t('landing.hero.tooltipNet', { amount: formatDemoAmount(demoPay.net, moneyStyle) })
            : t('landing.hero.tooltipDeductions', { amount: formatDemoAmount(demoPay.deductions, moneyStyle) })}
        </span>
      )}
    </div>
  )
}

export default function HeroPreview() {
  const { t, moneyStyle } = useI18n()
  return (
    <div className="pay-preview" aria-label={t('landing.hero.label')}>
      <div className="pay-preview-top">
        <div>
          <span className="preview-label">{t('landing.hero.eyebrow')}</span>
          <strong>{t('landing.hero.title')}</strong>
        </div>
        <span className="preview-icon" aria-hidden="true"><ChartNoAxesCombined size={20} /></span>
      </div>
      <div className="pay-preview-net">
        <span>{t('landing.hero.takeHome')}</span>
        <HeroPayAmount />
        <small>{t('landing.hero.afterDeductions')}</small>
      </div>
      <HeroPayBar />
      <div className="pay-preview-breakdown">
        <div>
          <span>{t('landing.hero.beforeDeductions')}</span>
          <strong>{formatDemoAmount(demoPay.gross, moneyStyle)}</strong>
        </div>
        <div>
          <span>{t('landing.hero.deductions')}</span>
          <strong>{formatDemoAmount(demoPay.deductions, moneyStyle)}</strong>
        </div>
      </div>
      <div className="pay-preview-footer"><Sparkles size={14} aria-hidden="true" /> {t('landing.hero.fictional')}</div>
    </div>
  )
}
