import { useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { CheckCircle2, Globe2, LockKeyhole, UserRound } from 'lucide-react'
import { createApiClient } from '../api'
import type { UserProfile } from '../api'

type Client = ReturnType<typeof createApiClient>
type Language = UserProfile['preferredLanguage']

type Props = {
  api: Client
  onUpdated: (profile: UserProfile) => void
  onPasswordChanged: () => void
}

const PHONE_PATTERN = /^(?=.*[0-9])[+0-9 ()-]{1,30}$/
const PASSWORD_RULE = 'Use at least 12 characters and at most 72 UTF-8 bytes.'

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
  const [saved, setSaved] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [language, setLanguage] = useState<Language>('en')

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [passwordError, setPasswordError] = useState('')

  function applyPersonal(profile: UserProfile) {
    setFirstName(profile.firstName ?? '')
    setLastName(profile.lastName ?? '')
    setPhone(profile.phone ?? '')
  }

  useEffect(() => {
    let active = true
    api
      .getProfile()
      .then((profile) => {
        if (!active) return
        setSaved(profile)
        applyPersonal(profile)
        setLanguage(profile.preferredLanguage)
      })
      .catch(() => {
        if (active) setError('Unable to load your account. Please try again.')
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
      setError('Enter your first and last name.')
      return
    }
    if (phone && !PHONE_PATTERN.test(phone)) {
      setError('Enter a valid phone number using digits and +, spaces or hyphens.')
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
      setMessage('Personal information saved.')
    } catch {
      setError('Unable to save your information. Please check the fields and try again.')
    } finally {
      setSaving(false)
    }
  }

  async function saveLanguage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    clearFeedback()
    setSaving(true)
    try {
      const profile = await api.updateProfile({ preferredLanguage: language })
      setSaved(profile)
      setLanguage(profile.preferredLanguage)
      onUpdated(profile)
      setMessage('Language preference saved.')
    } catch {
      setError('Unable to save your language preference. Please try again.')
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
      setPasswordError('New passwords do not match.')
      return
    }
    if (!isValidPassword(newPassword)) {
      setPasswordError(PASSWORD_RULE)
      return
    }
    setSaving(true)
    try {
      await api.changePassword(currentPassword, newPassword, confirmation)
      clearPasswords()
      onPasswordChanged()
    } catch {
      setPasswordError('Unable to change your password. Check your current password and try again.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <p role="status" className="account-loading">
        Loading your account…
      </p>
    )
  }
  if (!saved) {
    return (
      <p role="alert" className="error">
        {error || 'Unable to load your account.'}
      </p>
    )
  }

  const displayName = [saved.firstName, saved.lastName].filter(Boolean).join(' ') || saved.name || saved.email
  const initials = (
    saved.firstName && saved.lastName ? saved.firstName[0] + saved.lastName[0] : displayName.slice(0, 1)
  ).toUpperCase()

  return (
    <div className="account-page">
      <section className="account-identity" aria-label="Account summary">
        <span className="account-avatar">{initials}</span>
        <div>
          <h2>{displayName}</h2>
          <p>{saved.email}</p>
          <span className="role-badge">{saved.role}</span>
        </div>
      </section>

      {saved.demo && (
        <p className="form-note demo-account-note">
          This is a shared demo account, so its details are locked. Sign in with your own account to edit them.
        </p>
      )}
      <div role="status" className="success-message">
        {message && (
          <>
            <CheckCircle2 size={17} aria-hidden="true" /> {message}
          </>
        )}
      </div>
      <div role="alert" className="error">
        {error}
      </div>

      <section className="account-section">
        <SectionHeading
          icon={<UserRound size={19} />}
          title="Personal information"
          description="Your name and contact details."
        />
        {(!saved.firstName || !saved.lastName) && (
          <p className="form-note">Your existing display name is preserved until you save your first and last name.</p>
        )}
        <form className="profile-form" onSubmit={savePersonal}>
          <fieldset className="form-fieldset" disabled={saved.demo}>
          <div className="field-row">
            <div>
              <label htmlFor="first-name">First name</label>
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
              <label htmlFor="last-name">Last name</label>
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
              <label htmlFor="profile-email">Email address</label>
              <input id="profile-email" type="email" value={saved.email} readOnly />
              <p className="form-note">Email is read-only.</p>
            </div>
            <div>
              <label htmlFor="profile-phone">
                Phone number <span className="optional">(optional)</span>
              </label>
              <input
                id="profile-phone"
                type="tel"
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
              aria-label="Cancel personal changes"
            >
              Cancel
            </button>
            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
          </fieldset>
        </form>
      </section>

      <section className="account-section">
        <SectionHeading
          icon={<LockKeyhole size={19} />}
          title="Security"
          description="Changing your password signs out all active sessions."
        />
        <form className="profile-form" onSubmit={changePassword}>
          <fieldset className="form-fieldset" disabled={saved.demo}>
          <div className="field-row">
            <div>
              <label htmlFor="current-password">Current password</label>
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
              <label htmlFor="new-password">New password</label>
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
              <label htmlFor="confirm-password">Confirm new password</label>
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
          <p className="form-note">{PASSWORD_RULE}</p>
          <div role="alert" className="error">
            {passwordError}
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
              Clear
            </button>
            <button type="submit" className="primary-button" disabled={saving}>
              Update password
            </button>
          </div>
          </fieldset>
        </form>
      </section>

      <section className="account-section">
        <SectionHeading
          icon={<Globe2 size={19} />}
          title="Language preferences"
          description="Choose your preferred language for your account."
        />
        <form className="profile-form" onSubmit={saveLanguage}>
          <fieldset className="form-fieldset" disabled={saved.demo}>
          <div className="field-row">
            <div>
              <label htmlFor="profile-language">Preferred language</label>
              <select
                id="profile-language"
                value={language}
                onChange={(event) => setLanguage(event.target.value as Language)}
              >
                <option value="en">English</option>
                <option value="fr">Français</option>
              </select>
            </div>
          </div>
          <p className="form-note">Your preference is saved; interface translation will be added in a later phase.</p>
          <div className="form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => setLanguage(saved.preferredLanguage)}
              disabled={saving}
              aria-label="Cancel language changes"
            >
              Cancel
            </button>
            <button type="submit" className="primary-button" disabled={saving}>
              Save language
            </button>
          </div>
          </fieldset>
        </form>
      </section>
    </div>
  )
}
