import { Database, KeyRound, ListChecks, LockKeyhole, ScanSearch, UserRoundCheck } from 'lucide-react'

const items = [
  { icon: KeyRound, title: 'Signed sign-in tokens', description: 'Sign-in tokens are signed and checked using a fixed algorithm.' },
  { icon: LockKeyhole, title: 'Passwords are stored as hashes', description: 'Passwords are hashed using BCrypt before they are stored.' },
  { icon: UserRoundCheck, title: 'Access follows your role', description: 'Employees can view their own payslips; payroll management is restricted to HR.' },
  { icon: Database, title: 'Versioned database migrations', description: 'Database changes are tracked as versioned migrations.' },
  { icon: ListChecks, title: 'Automated tests', description: 'Automated tests are included in the project.' },
  { icon: ScanSearch, title: 'Secret-scanning hooks', description: 'Secret-scanning hooks are included in the repository.' },
]

export default function TrustStrip() {
  return (
    <section className="trust-section" id="trust" aria-labelledby="trust-heading">
      <div className="trust-heading">
        <span className="how-eyebrow">BUILT WITH CARE</span>
        <h2 id="trust-heading">How PayLens is built</h2>
        <p>A clear look at the safeguards and practices in this project.</p>
      </div>
      <ul className="trust-list">
        {items.map(({ icon: Icon, title, description }) => (
          <li key={title}>
            <span className="trust-icon"><Icon size={19} aria-hidden="true" /></span>
            <div><h3>{title}</h3><p>{description}</p></div>
          </li>
        ))}
      </ul>
    </section>
  )
}
