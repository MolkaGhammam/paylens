import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { createApiClient } from './api'

type Client = ReturnType<typeof createApiClient>

export default function ProfileView({ api, onUpdated, onPasswordChanged }: {
  api: Client; onUpdated: (email: string) => void; onPasswordChanged: () => void
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [passwordError, setPasswordError] = useState('')

  useEffect(() => {
    let active = true
    api.getProfile().then((profile) => {
      if (!active) return
      setName(profile.name ?? '')
      setEmail(profile.email)
      setRole(profile.role)
    }).catch(() => { if (active) setError('Unable to load your profile.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [api])

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(''); setMessage(''); setSaving(true)
    try {
      const profile = await api.updateProfile(name, email)
      setName(profile.name ?? '')
      setEmail(profile.email)
      onUpdated(profile.email)
      setMessage('Profile updated.')
    } catch { setError('Unable to update your profile. Check your details and try again.') }
    finally { setSaving(false) }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPasswordError('')
    if (newPassword !== confirmation) { setPasswordError('New passwords do not match.'); return }
    setSaving(true)
    try {
      await api.changePassword(currentPassword, newPassword)
      setCurrentPassword(''); setNewPassword(''); setConfirmation('')
      onPasswordChanged()
    } catch { setPasswordError('Unable to change your password. Check your current password and try again.') }
    finally { setSaving(false) }
  }

  if (loading) return <p role="status">Loading profile…</p>
  if (!email) return <p role="alert">{error || 'Unable to load your profile.'}</p>
  return <div className="profile-grid">
    <section className="payslip profile-card"><div className="section-header"><div><h2>Personal details</h2><p>Manage the information on your account.</p></div><span className="role-badge">{role}</span></div>
      <form className="profile-form" onSubmit={saveProfile}>
        <label htmlFor="profile-name">Name</label><input id="profile-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={120} required />
        <label htmlFor="profile-email">Email address</label><input id="profile-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={320} required />
        <p className="form-note">Your role is managed by your organization.</p>
        <div role="status" className="success-message">{message}</div><div role="alert" className="error">{error}</div>
        <button type="submit" className="primary-button" disabled={saving}>Save changes</button>
      </form>
    </section>
    <section className="payslip profile-card"><div className="section-header"><div><h2>Change password</h2><p>Changing your password signs out all active sessions.</p></div></div>
      <form className="profile-form" onSubmit={changePassword}>
        <label htmlFor="current-password">Current password</label><input id="current-password" type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required />
        <label htmlFor="new-password">New password</label><input id="new-password" type="password" autoComplete="new-password" minLength={12} maxLength={72} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required />
        <label htmlFor="confirm-password">Confirm new password</label><input id="confirm-password" type="password" autoComplete="new-password" minLength={12} maxLength={72} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required />
        <p className="form-note">Use at least 12 characters and at most 72 UTF-8 bytes.</p>
        <div role="alert" className="error">{passwordError}</div><button type="submit" className="primary-button" disabled={saving}>Update password</button>
      </form>
    </section>
  </div>
}
