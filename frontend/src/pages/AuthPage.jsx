import { useEffect, useState } from 'react'
import { ArrowLeft, KeyRound, LoaderCircle, UserRoundPlus } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import { useAuth } from '../auth/useAuth'

function AuthPage({ mode }) {
  const isRegister = mode === 'register'
  const navigate = useNavigate()
  const location = useLocation()
  const {
    authError,
    configurationError,
    loading,
    signIn,
    signUp,
    user,
  } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    if (!loading && user) {
      navigate('/dashboard', { replace: true })
    }
  }, [loading, navigate, user])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')

    if (isRegister && password !== confirmPassword) {
      setErrorMessage('Passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      if (isRegister) {
        const data = await signUp(email.trim(), password)
        if (data.session) {
          navigate('/dashboard', { replace: true })
        } else {
          setSuccessMessage(
            'Your account was created. Check your email to confirm your address, then sign in.',
          )
        }
      } else {
        await signIn(email.trim(), password)
        const destination = location.state?.from?.pathname || '/dashboard'
        navigate(destination, { replace: true })
      }
    } catch (error) {
      setErrorMessage(error.message || 'Authentication failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const isBusy = loading || submitting

  return (
    <section className="placeholder-page auth-page">
      <div className="container">
        <div className="placeholder-card auth-card">
          <div aria-hidden="true" className="placeholder-icon">
            {isRegister ? <UserRoundPlus /> : <KeyRound />}
          </div>
          <span className="section-kicker">
            {isRegister ? 'Join TenderBridge' : 'Welcome back'}
          </span>
          <h1>{isRegister ? 'Create your account' : 'Sign in to TenderBridge'}</h1>
          <p className="auth-intro">
            {isRegister
              ? 'Create an account to start exploring opportunities for your business.'
              : 'Sign in to continue to your TenderBridge workspace.'}
          </p>

          {(configurationError || authError) && (
            <div className="auth-message auth-message--error" role="alert">
              {configurationError || authError}
            </div>
          )}
          {errorMessage && (
            <div className="auth-message auth-message--error" role="alert">
              {errorMessage}
            </div>
          )}
          {successMessage && (
            <div className="auth-message auth-message--success" role="status">
              {successMessage}
            </div>
          )}

          <form
            aria-busy={isBusy}
            className="auth-form"
            onSubmit={handleSubmit}
          >
            <label className="auth-field" htmlFor="auth-email">
              Email address
              <input
                autoComplete="email"
                autoCapitalize="none"
                id="auth-email"
                name="email"
                onChange={(event) => setEmail(event.target.value)}
                required
                type="email"
                value={email}
              />
            </label>
            <label className="auth-field" htmlFor="auth-password">
              Password
              <input
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                id="auth-password"
                minLength={6}
                name="password"
                onChange={(event) => setPassword(event.target.value)}
                required
                type="password"
                value={password}
              />
              {isRegister && <small>Use at least 6 characters.</small>}
            </label>
            {isRegister && (
              <label className="auth-field" htmlFor="auth-confirm-password">
                Confirm password
                <input
                  autoComplete="new-password"
                  id="auth-confirm-password"
                  minLength={6}
                  name="confirmPassword"
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  required
                  type="password"
                  value={confirmPassword}
                />
              </label>
            )}
            <Button
              className="auth-submit"
              disabled={isBusy || Boolean(configurationError)}
              type="submit"
            >
              {isBusy ? (
                <>
                  <LoaderCircle aria-hidden="true" className="auth-spinner" />
                  {isRegister ? 'Creating account…' : 'Signing in…'}
                </>
              ) : (
                isRegister ? 'Create account' : 'Sign in'
              )}
            </Button>
          </form>

          <p className="placeholder-switch">
            {isRegister ? 'Already have an account?' : 'New to TenderBridge?'}{' '}
            <Link to={isRegister ? '/login' : '/register'}>
              {isRegister ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
          <Button className="auth-back" to="/" variant="secondary">
            <ArrowLeft aria-hidden="true" size={16} />
            Back to home
          </Button>
        </div>
      </div>
    </section>
  )
}

export default AuthPage
