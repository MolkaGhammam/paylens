import { useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { CheckCircle2, Globe2, LockKeyhole, UserRound } from 'lucide-react'
import { createApiClient } from '../api'
import type { UserProfile } from '../api'
import { LANGUAGES, isLanguage, useI18n } from '../i18n'
import type { Language } from '../i18n'

type Client = ReturnType<typeof createApiClient>

type Props = {
  api: Client
  onUpdated: (profile: UserProfile) => void
  onPasswordChanged: () => void
}

const PHONE_PATTERN = /^(?=.*[0-9])[+0-9 ()-]{1,30}$/

function isValidPassword(password: string) {
  return password.length >= 12 && new TextEncoder().encode(password).length <= 72
}

function SectionHeading({ icon, title, description }: { icon: ReactNode; title: string; description: string }) {
  return (
    <div className="account-section-heading">
      <span className="section-icon">{icon}</span>
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    </div>
  )
}

export default function ProfileView({ api, onUpdated, onPasswordChanged }: Props) {
  const { t, language: currentLanguage, setLanguage: applyLanguage } = useI18n()
  const [saved, setSaved] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  // Feedback is stored as dictionary keys so it follows a language switch.
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [language, setLanguage] = useState<Language>(currentLanguage)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [passwordError, setPasswordError] = useState('')

  function applyPersonal(profile: UserProfile) {
    setFirstName(profile.firstName ?? '')
    setLastName(profile.lastName ?? '')
    setPhone(profile.phone ?? '')
  }

  // A shared demo account keeps the visitor's language in the browser, not in the account.
  function languageOf(profile: UserProfile): Language {
    return !profile.demo && isLanguage(profile.preferredLanguage) ? profile.preferredLanguage : currentLanguage
  }

  useEffect(() => {
    let active = true
    api
      .getProfile()
      .then((profile) => {
        if (!active) return
        setSaved(profile)
        setFirstName(profile.firstName ?? '')
        setLastName(profile.lastName ?? '')
        setPhone(profile.phone ?? '')
        if (!profile.demo && isLanguage(profile.preferredLanguage)) setLanguage(profile.preferredLanguage)
      })
      .catch(() => {
        if (active) setError('profile.loadError')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [api])

  function clearFeedback() {
    setError('')
    setMessage('')
  }

  async function savePersonal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    clearFeedback()
    if (!firstName.trim() || !lastName.trim()) {
      setError('profile.personal.namesRequired')
      return
    }
    if (phone && !PHONE_PATTERN.test(phone)) {
      setError('profile.personal.phoneInvalid')
      return
    }
    setSaving(true)
    try {
      const profile = await api.updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim() || null,
      })
      setSaved(profile)
      applyPersonal(profile)
      onUpdated(profile)
      setMessage('profile.personal.saved')
    } catch {
      setError('profile.personal.saveFailed')
    } finally {
      setSaving(false)
    }
  }

  async function saveLanguage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    clearFeedback()
    if (saved?.demo) {
      applyLanguage(language)
      setMessage('profile.language.savedLocally')
      return
    }
    setSaving(true)
    try {
      const profile = await api.updateProfile({ preferredLanguage: language })
      setSaved(profile)
      onUpdated(profile)
      if (isLanguage(profile.preferredLanguage)) applyLanguage(profile.preferredLanguage)
      setMessage('profile.language.saved')
    } catch {
      setError('profile.language.failed')
    } finally {
      setSaving(false)
    }
  }

  function clearPasswords() {
    setCurrentPassword('')
    setNewPassword('')
    setConfirmation('')
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPasswordError('')
    if (newPassword !== confirmation) {
      setPasswordError('profile.security.mismatch')
      return
    }
    if (!isValidPassword(newPassword)) {
      setPasswordError('profile.security.rule')
      return
    }
    setSaving(true)
    try {
      await api.changePassword(currentPassword, newPassword, confirmation)
      clearPasswords()
      onPasswordChanged()
    } catch {
      setPasswordError('profile.security.failed')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <p role="status" className="account-loading">
        {t('profile.loading')}
      </p>
    )
  }
  if (!saved) {
    return (
      <p role="alert" className="error">
        {t(error || 'profile.loadErrorShort')}
      </p>
    )
  }

  const displayName = [saved.firstName, saved.lastName].filter(Boolean).join(' ') || saved.name || saved.email
  const initials = (
    saved.firstName && saved.lastName ? saved.firstName[0] + saved.lastName[0] : displayName.slice(0, 1)
  ).toUpperCase()

  return (
    <div className="account-page">
      <section className="account-identity" aria-label={t('profile.summary')}>
        <span className="account-avatar">{initials}</span>
        <div>
          <h2>{displayName}</h2>
          <p>{saved.email}</p>
          <span className="role-badge">{t(`profile.roleBadge.${saved.role}`)}</span>
        </div>
      </section>

      {saved.demo && <p className="form-note demo-account-note">{t('profile.demoNote')}</p>}
      <div role="status" className="success-message">
        {message && (
          <>
            <CheckCircle2 size={17} aria-hidden="true" /> {t(message)}
          </>
        )}
      </div>
      <div role="alert" className="error">
        {error && t(error)}
      </div>

      <section className="account-section">
        <SectionHeading
          icon={<UserRound size={19} />}
          title={t('profile.personal.title')}
          description={t('profile.personal.description')}
        />
        {(!saved.firstName || !saved.lastName) && <p className="form-note">{t('profile.personal.legacyNote')}</p>}
        <form className="profile-form" onSubmit={savePersonal}>
          <fieldset className="form-fieldset" disabled={saved.demo}>
            <div className="field-row">
              <div>
                <label htmlFor="first-name">{t('profile.personal.firstName')}</label>
                <input
                  id="first-name"
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  maxLength={50}
                  autoComplete="given-name"
                  required
                />
              </div>
              <div>
                <label htmlFor="last-name">{t('profile.personal.lastName')}</label>
                <input
                  id="last-name"
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  maxLength={50}
                  autoComplete="family-name"
                  required
                />
              </div>
            </div>
            <div className="field-row">
              <div>
                <label htmlFor="profile-email">{t('profile.personal.email')}</label>
                <input id="profile-email" type="email" dir="ltr" value={saved.email} readOnly />
                <p className="form-note">{t('profile.personal.emailReadOnly')}</p>
              </div>
              <div>
                <label htmlFor="profile-phone">
                  {t('profile.personal.phone')} <span className="optional">{t('profile.personal.optional')}</span>
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  dir="ltr"
                  autoComplete="tel"
                  maxLength={30}
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                />
              </div>
            </div>
            <div className="form-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  applyPersonal(saved)
                  clearFeedback()
                }}
                disabled={saving}
                aria-label={t('profile.personal.cancelLabel')}
              >
                {t('profile.personal.cancel')}
              </button>
              <button type="submit" className="primary-button" disabled={saving}>
                {saving ? t('profile.personal.saving') : t('profile.personal.save')}
              </button>
            </div>
          </fieldset>
        </form>
      </section>

      <section className="account-section">
        <SectionHeading
          icon={<LockKeyhole size={19} />}
          title={t('profile.security.title')}
          description={t('profile.security.description')}
        />
        <form className="profile-form" onSubmit={changePassword}>
          <fieldset className="form-fieldset" disabled={saved.demo}>
            <div className="field-row">
              <div>
                <label htmlFor="current-password">{t('profile.security.current')}</label>
                <input
                  id="current-password"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  required
                />
              </div>
            </div>
            <div className="field-row">
              <div>
                <label htmlFor="new-password">{t('profile.security.new')}</label>
                <input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={72}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  required
                />
              </div>
              <div>
                <label htmlFor="confirm-password">{t('profile.security.confirm')}</label>
                <input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={72}
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  required
                />
              </div>
            </div>
            <p className="form-note">{t('profile.security.rule')}</p>
            <div role="alert" className="error">
              {passwordError && t(passwordError)}
            </div>
            <div className="form-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  clearPasswords()
                  setPasswordError('')
                }}
                disabled={saving}
              >
                {t('profile.security.clear')}
              </button>
              <button type="submit" className="primary-button" disabled={saving}>
                {t('profile.security.update')}
              </button>
            </div>
          </fieldset>
        </form>
      </section>

      <section className="account-section">
        <SectionHeading
          icon={<Globe2 size={19} />}
          title={t('profile.language.title')}
          description={t('profile.language.description')}
        />
        <form className="profile-form" onSubmit={saveLanguage}>
          <div className="field-row">
            <div>
              <label htmlFor="profile-language">{t('profile.language.label')}</label>
              <select
                id="profile-language"
                value={language}
                onChange={(event) => isLanguage(event.target.value) && setLanguage(event.target.value)}
              >
                {LANGUAGES.map(({ code, name }) => (
                  <option key={code} value={code} lang={code}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <p className="form-note">{saved.demo ? t('profile.language.demoNote') : t('profile.language.note')}</p>
          <div className="form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => setLanguage(languageOf(saved))}
              disabled={saving}
              aria-label={t('profile.language.cancelLabel')}
            >
              {t('profile.language.cancel')}
            </button>
            <button type="submit" className="primary-button" disabled={saving}>
              {t('profile.language.save')}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
