import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { signUp } from '../api/auth.api'
import { AuthShell } from '../components/AuthShell'
import { useAuth } from '../context/useAuth'

export function SignupPage() {
  const [form, setForm] = useState({ firstName: '', lastName: '', username: '', email: '', password: '', confirmPassword: '' })
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { establishSession } = useAuth()
  const navigate = useNavigate()

  function updateField(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (form.password !== form.confirmPassword) {
      setError('Those passwords do not match.')
      return
    }
    setIsSubmitting(true)
    try {
      const result = await signUp({
        firstName: form.firstName,
        lastName: form.lastName,
        username: form.username,
        email: form.email,
        password: form.password,
      })
      establishSession(result.tokens)
      navigate('/dashboard', { replace: true })
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to create your account. Try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthShell
      eyebrow="GET STARTED"
      title="Create your account"
      description="Set up your private FinSight workspace in a few steps."
      footer={<>Already have an account? <Link to="/login">Sign in</Link></>}
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-field-row">
          <label className="auth-field" htmlFor="signup-first-name"><span>First name</span><input id="signup-first-name" autoComplete="given-name" value={form.firstName} onChange={(event) => updateField('firstName', event.target.value)} required /></label>
          <label className="auth-field" htmlFor="signup-last-name"><span>Last name</span><input id="signup-last-name" autoComplete="family-name" value={form.lastName} onChange={(event) => updateField('lastName', event.target.value)} required /></label>
        </div>
        <label className="auth-field" htmlFor="signup-username"><span>Username</span><input id="signup-username" autoComplete="username" minLength={3} maxLength={50} value={form.username} onChange={(event) => updateField('username', event.target.value)} required /></label>
        <label className="auth-field" htmlFor="signup-email"><span>Email address</span><input id="signup-email" type="email" autoComplete="email" value={form.email} onChange={(event) => updateField('email', event.target.value)} required /></label>
        <label className="auth-field" htmlFor="signup-password"><span>Password</span><input id="signup-password" type="password" autoComplete="new-password" minLength={12} maxLength={128} value={form.password} onChange={(event) => updateField('password', event.target.value)} required /><small>Use at least 12 characters.</small></label>
        <label className="auth-field" htmlFor="signup-confirm-password"><span>Confirm password</span><input id="signup-confirm-password" type="password" autoComplete="new-password" minLength={12} maxLength={128} value={form.confirmPassword} onChange={(event) => updateField('confirmPassword', event.target.value)} required /></label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="auth-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creating account…' : 'Create account'} <span aria-hidden="true">→</span>
        </button>
      </form>
    </AuthShell>
  )
}
