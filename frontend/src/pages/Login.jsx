import { useState } from 'react'

function Login({ navigate, onLogin, isAdminLogin = false }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const validateEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    const normalizedEmail = email.trim()
    if (!validateEmail(normalizedEmail)) {
      setError('Enter a valid email address.')
      return
    }
    if (!password) {
      setError('Password is required.')
      return
    }

    setLoading(true)
    try {
      const response = await fetch(isAdminLogin ? '/api/auth/admin/login' : '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: normalizedEmail, password }),
      })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.message || 'Incorrect email or password.')
      }

      onLogin(data.user)
      navigate(isAdminLogin ? '/admin' : '/dashboard')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="login-title">
        <div className="brand-mark">DV</div>
        <p className="auth-kicker">{isAdminLogin ? 'Administrator access' : 'Welcome back'}</p>
        <h1 id="login-title">{isAdminLogin ? 'Admin sign in' : 'Sign in to your account'}</h1>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <label htmlFor="login-email">Email address</label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={loading}
          />

          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={loading}
          />

          <button className="primary-button" type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="auth-switch">
          {isAdminLogin ? (
            <>
              Not an administrator?{' '}
              <button type="button" className="link-button" onClick={() => navigate('/login')}>
                Standard sign in
              </button>
            </>
          ) : (
            <>
              Don&apos;t have an account?{' '}
              <button type="button" className="link-button" onClick={() => navigate('/register')}>
                Create account
              </button>
              <span className="login-separator"> · </span>
              <button type="button" className="link-button" onClick={() => navigate('/admin/login')}>
                Admin sign in
              </button>
            </>
          )}
        </p>
      </section>
    </main>
  )
}

export default Login
