import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { requestPasswordReset } from '../api/auth.api'
import { AuthShell } from '../components/AuthShell'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')
    setResetToken('')
    setIsSubmitting(true)
    try {
      const result = await requestPasswordReset(email)
      setMessage(result.message)
      if (result.resetToken) setResetToken(result.resetToken)
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to request a password reset.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthShell
      eyebrow="ACCOUNT RECOVERY"
      title="Reset your password"
      description="Enter your account email. If an active account exists, reset instructions will be sent."
      footer={<>Remembered your password? <Link to="/login">Back to sign in</Link></>}
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="auth-field" htmlFor="reset-email"><span>Email address</span><input id="reset-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        {message && <p className="auth-success" role="status">{message}</p>}
        {resetToken && <Link className="auth-reset-link" to={`/reset-password?token=${encodeURIComponent(resetToken)}`}>Continue to choose a new password</Link>}
        <button className="auth-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Sending request…' : 'Send reset instructions'} <span aria-hidden="true">→</span>
        </button>
      </form>
    </AuthShell>
  )
}
