import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { resetPassword } from '../api/auth.api'
import { AuthShell } from '../components/AuthShell'

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!token) {
      setError('This reset link is missing its token. Request a new one.')
      return
    }
    if (password !== confirmPassword) {
      setError('Those passwords do not match.')
      return
    }
    setIsSubmitting(true)
    try {
      await resetPassword(token, password)
      navigate('/login?passwordReset=success', { replace: true })
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to reset your password.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthShell
      eyebrow="CHOOSE A NEW PASSWORD"
      title="Secure your account"
      description="Choose a password with at least 12 characters."
      footer={<>Need another reset link? <Link to="/forgot-password">Request one</Link></>}
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="auth-field" htmlFor="new-password"><span>New password</span><input id="new-password" type="password" autoComplete="new-password" minLength={12} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
        <label className="auth-field" htmlFor="confirm-new-password"><span>Confirm new password</span><input id="confirm-new-password" type="password" autoComplete="new-password" minLength={12} maxLength={128} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required /></label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="auth-submit" type="submit" disabled={isSubmitting || !token}>
          {isSubmitting ? 'Updating password…' : 'Update password'} <span aria-hidden="true">→</span>
        </button>
      </form>
    </AuthShell>
  )
}
