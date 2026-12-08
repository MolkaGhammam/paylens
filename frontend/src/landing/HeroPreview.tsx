import { useEffect, useState } from 'react'
import { ChartNoAxesCombined, Sparkles } from 'lucide-react'
import { demoPay, formatDemoAmount } from '../demoPay'

const COUNT_UP_MS = 1200
const netShare = `${demoPay.net * 100 / demoPay.gross}%`

function prefersReducedMotion() {
  return typeof window.matchMedia !== 'function'
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function HeroPayAmount() {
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
    <strong data-testid="hero-net-amount" aria-label={formatDemoAmount(demoPay.net)}>
      {formatDemoAmount(amount)}
    </strong>
  )
}

function HeroPayBar() {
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
      <div className="pay-preview-bar" aria-label="Pay distribution">
        <button type="button" aria-label="Take-home pay" style={{ width: netShare }} {...segment('net')} />
        <button type="button" aria-label="Deductions" {...segment('deductions')} />
      </div>
      {active && (
        <span className="hero-bar-tooltip" id="hero-pay-tooltip" role="tooltip">
          {active === 'net'
            ? `Take-home pay: ${formatDemoAmount(demoPay.net)}`
            : `Deductions: ${formatDemoAmount(demoPay.deductions)}`}
        </span>
      )}
    </div>
  )
}

export default function HeroPreview() {
  return (
    <div className="pay-preview" aria-label="Fictional payroll example">
      <div className="pay-preview-top">
        <div>
          <span className="preview-label">YOUR PAY AT A GLANCE</span>
          <strong>Monthly payslip</strong>
        </div>
        <span className="preview-icon" aria-hidden="true"><ChartNoAxesCombined size={20} /></span>
      </div>
      <div className="pay-preview-net">
        <span>Take-home pay</span>
        <HeroPayAmount />
        <small>After deductions</small>
      </div>
      <HeroPayBar />
      <div className="pay-preview-breakdown">
        <div><span>Before deductions</span><strong>{formatDemoAmount(demoPay.gross)}</strong></div>
        <div><span>Deductions</span><strong>{formatDemoAmount(demoPay.deductions)}</strong></div>
      </div>
      <div className="pay-preview-footer"><Sparkles size={14} aria-hidden="true" /> Fictional demo data</div>
    </div>
  )
}
