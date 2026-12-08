import { useState } from 'react'
import { ArrowDownToLine, ArrowRight, ReceiptText, WalletCards } from 'lucide-react'
import { demoPay, formatDemoAmount } from '../demoPay'

const RULES_NOTE = 'Illustrative rules, not Tunisian tax law.'

const steps = [
  {
    title: 'Gross salary',
    amount: formatDemoAmount(demoPay.gross),
    subtitle: 'Your starting point',
    description: 'This is the amount earned before anything is taken out.',
    icon: WalletCards,
  },
  {
    title: 'Deductions',
    amount: formatDemoAmount(demoPay.deductions),
    subtitle: 'What is taken out',
    description: `Contributions and tax are taken from your gross salary. In this example, they add up to ${formatDemoAmount(demoPay.deductions)}.`,
    icon: ReceiptText,
  },
  {
    title: 'Take-home pay',
    amount: formatDemoAmount(demoPay.net),
    subtitle: 'What you take home',
    description: 'After deductions, this is the amount left from your salary.',
    icon: ArrowDownToLine,
  },
]

function TaxLadder() {
  return (
    <section id="tax-ladder" className="tax-ladder" aria-label="Tax brackets">
      <p className="tax-rules-note">{RULES_NOTE}</p>
      <p>Each rate applies only to the part of your salary in that range.</p>
      {demoPay.brackets.map((bracket) => {
        const range = bracket.to === null
          ? `Above ${formatDemoAmount(bracket.from)}`
          : `${formatDemoAmount(bracket.from)} to ${formatDemoAmount(bracket.to)}`
        const fill = bracket.to === null ? 0 : bracket.reached * 100 / (bracket.to - bracket.from)
        return (
          <div className="tax-bracket" key={bracket.from}>
            <div><strong>{range}</strong><span>{bracket.rate}%</span></div>
            <div className="tax-bar" aria-hidden="true"><span style={{ width: `${fill}%` }} /></div>
            <div>
              <small>
                {bracket.reached === 0
                  ? 'Your income did not reach this bracket'
                  : `${formatDemoAmount(bracket.reached)} of income in this bracket`}
              </small>
              <strong>{formatDemoAmount(bracket.tax)}</strong>
            </div>
          </div>
        )
      })}
    </section>
  )
}

function DeductionDetails() {
  const [taxOpen, setTaxOpen] = useState(false)
  return (
    <div className="demo-deductions">
      <div><span>Contribution</span><strong>{formatDemoAmount(demoPay.contribution)}</strong></div>
      <div><span>Tax</span><strong>{formatDemoAmount(demoPay.tax)}</strong></div>
      <div><span>Total deductions</span><strong>{formatDemoAmount(demoPay.deductions)}</strong></div>
      <button type="button" aria-expanded={taxOpen} aria-controls="tax-ladder" onClick={() => setTaxOpen(!taxOpen)}>
        Why this tax? <span aria-hidden="true">{taxOpen ? '-' : '+'}</span>
      </button>
      {taxOpen && <TaxLadder />}
    </div>
  )
}

export default function PayWalkthrough() {
  const [step, setStep] = useState(0)
  const current = steps[step]
  const Icon = current.icon
  const gross = formatDemoAmount(demoPay.gross)
  const deductions = formatDemoAmount(demoPay.deductions)
  const net = formatDemoAmount(demoPay.net)

  return (
    <section className="how-it-works" id="pay-demo" aria-labelledby="how-heading">
      <div className="how-heading">
        <span className="how-eyebrow">A LITTLE CLARITY GOES A LONG WAY</span>
        <h2 id="how-heading">See your pay come together.</h2>
        <p>Curious about the numbers? Tap through this example to see what each part means.</p>
        <p className="demo-rules-note">{RULES_NOTE}</p>
      </div>

      <div className="demo-layout">
        <div className="demo-steps" aria-label="Explore the payslip example">
          {steps.map((item, index) => (
            <button
              type="button"
              key={item.title}
              className={`demo-step ${step === index ? 'is-active' : ''}`}
              aria-pressed={step === index}
              onClick={() => setStep(index)}
            >
              <span className="demo-step-number">0{index + 1}</span>
              <span><strong>{item.title}</strong><small>{item.subtitle}</small></span>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          ))}
        </div>

        <div className="demo-visual" aria-live="polite">
          <div className="demo-visual-top"><span>EXAMPLE PAYSLIP</span><span>FICTIONAL DATA</span></div>
          <div className="demo-feature">
            <span className="demo-feature-icon"><Icon size={23} /></span>
            <div><span>{current.title}</span><strong>{current.amount}</strong></div>
          </div>
          <p className="demo-description">{current.description}</p>
          {step === 1 && <DeductionDetails />}

          <div
            className="demo-math"
            aria-label={`Gross salary ${gross} minus deductions ${deductions} equals take-home pay ${net}`}
          >
            <div className={step === 0 ? 'is-active' : ''}><span>Gross salary</span><strong>{gross}</strong></div>
            <span className="demo-operator">&minus;</span>
            <div className={step === 1 ? 'is-active' : ''}><span>Deductions</span><strong>{deductions}</strong></div>
            <span className="demo-operator">=</span>
            <div className={step === 2 ? 'is-active' : ''}><span>Take-home</span><strong>{net}</strong></div>
          </div>
          <div className="demo-progress" aria-hidden="true">
            <span style={{ width: `${demoPay.net * 100 / demoPay.gross}%` }} /><span />
          </div>
          <p className="demo-caption">Amounts shown in TND &middot; A fictional example</p>
        </div>
      </div>

      <div className="demo-footer">
        <span>Every number has a story. Now you can see it.</span>
        <button type="button" onClick={() => setStep((step + 1) % steps.length)}>
          Explore {step === 2 ? 'again' : 'next'} <ArrowRight size={16} />
        </button>
      </div>
    </section>
  )
}
