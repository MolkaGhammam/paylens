import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Eye, EyeOff, ShieldCheck, X } from 'lucide-react'
import { useI18n } from '../i18n'

type Props = {
  error: string
  onSubmit: (email: string, password: string) => Promise<boolean>
  onClose: () => void
}

const FOCUSABLE = '.auth-card button:not(:disabled), .auth-card input:not(:disabled)'

export default function LoginDialog({ error, onSubmit, onClose }: Props) {
  const { t } = useI18n()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    document.getElementById('email')?.focus()
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
      if (event.key !== 'Tab') return
      const controls = Array.from(document.querySelectorAll<HTMLElement>(FOCUSABLE))
      const first = controls[0]
      const last = controls[controls.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    try {
      await onSubmit(email, password)
    } finally {
      setPassword('')
      setPending(false)
    }
  }

  return (
    <section
      className="auth-content"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-heading"
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
    >
      <div className="auth-card">
        <button type="button" className="auth-close" aria-label={t('login.close')} onClick={onClose}>
          <X size={21} />
        </button>
        <p className="auth-welcome">{t('login.eyebrow')}</p>
        <h2 id="login-heading">{t('login.title')}</h2>
        <p className="auth-description">{t('login.description')}</p>

        <form onSubmit={handleSubmit} className="auth-form">
          <label htmlFor="email">{t('login.email')}</label>
          <input
            id="email"
            type="email"
            autoComplete="username"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="password">{t('login.password')}</label>
          <div className="password-control">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <button
              type="button"
              className="password-toggle"
              aria-label={showPassword ? t('login.hidePassword') : t('login.showPassword')}
              onClick={() => setShowPassword((value) => !value)}
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>

          <div className="error" role="alert">{error}</div>
          <button type="submit" className="primary-button" disabled={pending}>
            {pending ? t('login.pending') : t('login.submit')}
          </button>
        </form>
        <p className="auth-note"><ShieldCheck size={16} /> {t('login.protected')}</p>
      </div>
    </section>
  )
}
