import { useState } from 'react'
import { ArrowDownToLine, ArrowRight, ReceiptText, WalletCards } from 'lucide-react'
import { demoPay, formatDemoAmount } from '../demoPay'
import { useI18n } from '../i18n'

const steps = [
  { id: 'gross', icon: WalletCards, amount: demoPay.gross },
  { id: 'deductions', icon: ReceiptText, amount: demoPay.deductions },
  { id: 'net', icon: ArrowDownToLine, amount: demoPay.net },
] as const

function TaxLadder() {
  const { t, moneyStyle } = useI18n()
  const amount = (minorUnits: number) => formatDemoAmount(minorUnits, moneyStyle)
  return (
    <section id="tax-ladder" className="tax-ladder" aria-label={t('landing.walkthrough.brackets')}>
      <p className="tax-rules-note">{t('landing.walkthrough.rulesNote')}</p>
      <p>{t('landing.walkthrough.bracketsIntro')}</p>
      {demoPay.brackets.map((bracket) => {
        const range = bracket.to === null
          ? t('landing.walkthrough.above', { amount: amount(bracket.from) })
          : t('landing.walkthrough.range', { from: amount(bracket.from), to: amount(bracket.to) })
        const fill = bracket.to === null ? 0 : bracket.reached * 100 / (bracket.to - bracket.from)
        return (
          <div className="tax-bracket" key={bracket.from}>
            <div><strong>{range}</strong><span>{bracket.rate}%</span></div>
            <div className="tax-bar" aria-hidden="true"><span style={{ width: `${fill}%` }} /></div>
            <div>
              <small>
                {bracket.reached === 0
                  ? t('landing.walkthrough.notReached')
                  : t('landing.walkthrough.inBracket', { amount: amount(bracket.reached) })}
              </small>
              <strong>{amount(bracket.tax)}</strong>
            </div>
          </div>
        )
      })}
    </section>
  )
}

function DeductionDetails() {
  const { t, moneyStyle } = useI18n()
  const [taxOpen, setTaxOpen] = useState(false)
  return (
    <div className="demo-deductions">
      <div><span>{t('landing.walkthrough.contribution')}</span><strong>{formatDemoAmount(demoPay.contribution, moneyStyle)}</strong></div>
      <div><span>{t('landing.walkthrough.tax')}</span><strong>{formatDemoAmount(demoPay.tax, moneyStyle)}</strong></div>
      <div><span>{t('landing.walkthrough.totalDeductions')}</span><strong>{formatDemoAmount(demoPay.deductions, moneyStyle)}</strong></div>
      <button type="button" aria-expanded={taxOpen} aria-controls="tax-ladder" onClick={() => setTaxOpen(!taxOpen)}>
        {t('landing.walkthrough.whyTax')} <span aria-hidden="true">{taxOpen ? '-' : '+'}</span>
      </button>
      {taxOpen && <TaxLadder />}
    </div>
  )
}

export default function PayWalkthrough() {
  const { t, moneyStyle } = useI18n()
  const [step, setStep] = useState(0)
  const current = steps[step]
  const Icon = current.icon
  const gross = formatDemoAmount(demoPay.gross, moneyStyle)
  const deductions = formatDemoAmount(demoPay.deductions, moneyStyle)
  const net = formatDemoAmount(demoPay.net, moneyStyle)
  const text = (id: string, part: 'title' | 'subtitle' | 'description') =>
    t(`landing.walkthrough.steps.${id}.${part}`, { amount: deductions })

  return (
    <section className="how-it-works" id="pay-demo" aria-labelledby="how-heading">
      <div className="how-heading">
        <span className="how-eyebrow">{t('landing.walkthrough.eyebrow')}</span>
        <h2 id="how-heading">{t('landing.walkthrough.title')}</h2>
        <p>{t('landing.walkthrough.intro')}</p>
        <p className="demo-rules-note">{t('landing.walkthrough.rulesNote')}</p>
      </div>

      <div className="demo-layout">
        <div className="demo-steps" aria-label={t('landing.walkthrough.stepsLabel')}>
          {steps.map((item, index) => (
            <button
              type="button"
              key={item.id}
              className={`demo-step ${step === index ? 'is-active' : ''}`}
              aria-pressed={step === index}
              onClick={() => setStep(index)}
            >
              <span className="demo-step-number">0{index + 1}</span>
              <span><strong>{text(item.id, 'title')}</strong><small>{text(item.id, 'subtitle')}</small></span>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          ))}
        </div>

        <div className="demo-visual" aria-live="polite">
          <div className="demo-visual-top">
            <span>{t('landing.walkthrough.exampleTop')}</span>
            <span>{t('landing.walkthrough.fictionalTop')}</span>
          </div>
          <div className="demo-feature">
            <span className="demo-feature-icon"><Icon size={23} /></span>
            <div><span>{text(current.id, 'title')}</span><strong>{formatDemoAmount(current.amount, moneyStyle)}</strong></div>
          </div>
          <p className="demo-description">{text(current.id, 'description')}</p>
          {step === 1 && <DeductionDetails />}

          <div className="demo-math" aria-label={t('landing.walkthrough.mathLabel', { gross, deductions, net })}>
            <div className={step === 0 ? 'is-active' : ''}><span>{t('landing.walkthrough.math.gross')}</span><strong>{gross}</strong></div>
            <span className="demo-operator">&minus;</span>
            <div className={step === 1 ? 'is-active' : ''}><span>{t('landing.walkthrough.math.deductions')}</span><strong>{deductions}</strong></div>
            <span className="demo-operator">=</span>
            <div className={step === 2 ? 'is-active' : ''}><span>{t('landing.walkthrough.math.net')}</span><strong>{net}</strong></div>
          </div>
          <div className="demo-progress" aria-hidden="true">
            <span style={{ width: `${demoPay.net * 100 / demoPay.gross}%` }} /><span />
          </div>
          <p className="demo-caption">{t('landing.walkthrough.caption')}</p>
        </div>
      </div>

      <div className="demo-footer">
        <span>{t('landing.walkthrough.footer')}</span>
        <button type="button" onClick={() => setStep((step + 1) % steps.length)}>
          {step === 2 ? t('landing.walkthrough.exploreAgain') : t('landing.walkthrough.exploreNext')} <ArrowRight size={16} />
        </button>
      </div>
    </section>
  )
}
