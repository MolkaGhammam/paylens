import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { createApiClient } from './api'
import type { UserProfile } from './api'
import { CheckCircle2, Globe2, LockKeyhole, UserRound } from 'lucide-react'

type Client = ReturnType<typeof createApiClient>

export default function ProfileView({ api, onUpdated, onPasswordChanged }: {
  api: Client; onUpdated: (profile: UserProfile) => void; onPasswordChanged: () => void
}) {
  const [saved, setSaved] = useState<UserProfile | null>(null)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [language, setLanguage] = useState<'en' | 'fr'>('en')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [passwordError, setPasswordError] = useState('')

  function applyProfile(profile: UserProfile) {
    setSaved(profile)
    setFirstName(profile.firstName ?? '')
    setLastName(profile.lastName ?? '')
    setPhone(profile.phone ?? '')
    setLanguage(profile.preferredLanguage)
  }

  useEffect(() => {
    let active = true
    api.getProfile().then((profile) => { if (active) applyProfile(profile) })
      .catch(() => { if (active) setError('Unable to load your account. Please try again.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [api])

  async function savePersonal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(''); setMessage('')
    if (!firstName.trim() || !lastName.trim()) { setError('Enter your first and last name.'); return }
    if (phone && !/^(?=.*[0-9])[+0-9 ()-]{1,30}$/.test(phone)) { setError('Enter a valid phone number using digits and +, spaces or hyphens.'); return }
    setSaving(true)
    try {
      const profile = await api.updateProfile({ firstName: firstName.trim(), lastName: lastName.trim(), phone: phone.trim() || null })
      setSaved(profile); setFirstName(profile.firstName ?? ''); setLastName(profile.lastName ?? ''); setPhone(profile.phone ?? ''); onUpdated(profile); setMessage('Personal information saved.')
    } catch { setError('Unable to save your information. Please check the fields and try again.') }
    finally { setSaving(false) }
  }

  async function saveLanguage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(''); setMessage(''); setSaving(true)
    try {
      const profile = await api.updateProfile({ preferredLanguage: language })
      setSaved(profile); setLanguage(profile.preferredLanguage); onUpdated(profile); setMessage('Language preference saved.')
    } catch { setError('Unable to save your language preference. Please try again.') }
    finally { setSaving(false) }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPasswordError('')
    if (newPassword !== confirmation) { setPasswordError('New passwords do not match.'); return }
    if (newPassword.length < 12 || new TextEncoder().encode(newPassword).length > 72) {
      setPasswordError('Use at least 12 characters and at most 72 UTF-8 bytes.'); return
    }
    setSaving(true)
    try {
      await api.changePassword(currentPassword, newPassword, confirmation)
      setCurrentPassword(''); setNewPassword(''); setConfirmation(''); onPasswordChanged()
    } catch { setPasswordError('Unable to change your password. Check your current password and try again.') }
    finally { setSaving(false) }
  }

  if (loading) return <p role="status" className="account-loading">Loading your account…</p>
  if (!saved) return <p role="alert" className="error">{error || 'Unable to load your account.'}</p>
  const displayName = [saved.firstName, saved.lastName].filter(Boolean).join(' ') || saved.name || saved.email
  const initials = (saved.firstName && saved.lastName ? saved.firstName[0] + saved.lastName[0] : displayName.slice(0, 1)).toUpperCase()
  return <div className="account-page">
    <section className="account-identity" aria-label="Account summary"><span className="account-avatar">{initials}</span><div><h2>{displayName}</h2><p>{saved.email}</p><span className="role-badge">{saved.role}</span></div></section>
    <div role="status" className="success-message">{message && <><CheckCircle2 size={17} aria-hidden="true" /> {message}</>}</div>
    <div role="alert" className="error">{error}</div>
    <section className="account-section"><div className="account-section-heading"><span className="section-icon"><UserRound size={19} /></span><div><h2>Personal information</h2><p>Your name and contact details.</p></div></div>
      {(!saved.firstName || !saved.lastName) && <p className="form-note">Your existing display name is preserved until you save your first and last name.</p>}
      <form className="profile-form" onSubmit={savePersonal}>
        <div className="field-row"><div><label htmlFor="first-name">First name</label><input id="first-name" value={firstName} onChange={(event) => setFirstName(event.target.value)} maxLength={50} autoComplete="given-name" required /></div><div><label htmlFor="last-name">Last name</label><input id="last-name" value={lastName} onChange={(event) => setLastName(event.target.value)} maxLength={50} autoComplete="family-name" required /></div></div>
        <div className="field-row"><div><label htmlFor="profile-email">Email address</label><input id="profile-email" type="email" value={saved.email} readOnly /><p className="form-note">Email is read-only.</p></div><div><label htmlFor="profile-phone">Phone number <span className="optional">(optional)</span></label><input id="profile-phone" type="tel" autoComplete="tel" maxLength={30} value={phone} onChange={(event) => setPhone(event.target.value)} /></div></div>
        <div className="form-actions"><button type="button" className="secondary-button" onClick={() => { setFirstName(saved.firstName ?? ''); setLastName(saved.lastName ?? ''); setPhone(saved.phone ?? ''); setError(''); setMessage('') }} disabled={saving} aria-label="Cancel personal changes">Cancel</button><button type="submit" className="primary-button" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button></div>
      </form>
    </section>
    <section className="account-section"><div className="account-section-heading"><span className="section-icon"><LockKeyhole size={19} /></span><div><h2>Security</h2><p>Changing your password signs out all active sessions.</p></div></div>
      <form className="profile-form" onSubmit={changePassword}>
        <div className="field-row"><div><label htmlFor="current-password">Current password</label><input id="current-password" type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required /></div></div>
        <div className="field-row"><div><label htmlFor="new-password">New password</label><input id="new-password" type="password" autoComplete="new-password" minLength={12} maxLength={72} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required /></div><div><label htmlFor="confirm-password">Confirm new password</label><input id="confirm-password" type="password" autoComplete="new-password" minLength={12} maxLength={72} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required /></div></div>
        <p className="form-note">Use at least 12 characters and at most 72 UTF-8 bytes.</p><div role="alert" className="error">{passwordError}</div>
        <div className="form-actions"><button type="button" className="secondary-button" onClick={() => { setCurrentPassword(''); setNewPassword(''); setConfirmation(''); setPasswordError('') }} disabled={saving}>Clear</button><button type="submit" className="primary-button" disabled={saving}>Update password</button></div>
      </form>
    </section>
    <section className="account-section"><div className="account-section-heading"><span className="section-icon"><Globe2 size={19} /></span><div><h2>Language preferences</h2><p>Choose your preferred language for your account.</p></div></div>
      <form className="profile-form" onSubmit={saveLanguage}><div className="field-row"><div><label htmlFor="profile-language">Preferred language</label><select id="profile-language" value={language} onChange={(event) => setLanguage(event.target.value as 'en' | 'fr')}><option value="en">English</option><option value="fr">Français</option></select></div></div><p className="form-note">Your preference is saved; interface translation will be added in a later phase.</p><div className="form-actions"><button type="button" className="secondary-button" onClick={() => setLanguage(saved.preferredLanguage)} disabled={saving} aria-label="Cancel language changes">Cancel</button><button type="submit" className="primary-button" disabled={saving}>Save language</button></div></form>
    </section>
  </div>
}
