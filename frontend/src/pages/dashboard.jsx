import { useEffect, useState } from 'react'

function Dashboard({ user, navigate, setUser }) {
  const [profile, setProfile] = useState(user)
  const [error, setError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => {
    let active = true

    fetch('/api/users/profile', { credentials: 'include' })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(data.message || 'Unable to load profile.')
        if (active) setProfile(data.user)
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })

    return () => {
      active = false
    }
  }, [])

  const logout = async () => {
    setLoggingOut(true)
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      })
    } finally {
      setUser(null)
      navigate('/login')
    }
  }

  return (
    <main className="dashboard-page">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark small">DV</div>
          <span>DevOps Portal</span>
        </div>
        <nav aria-label="Main navigation">
          <button type="button" className="nav-item active">Dashboard</button>
          {profile?.role === 'ADMIN' && (
            <button type="button" className="nav-item" onClick={() => navigate('/admin')}>
              Admin
            </button>
          )}
        </nav>
        <button type="button" className="logout-button" onClick={logout} disabled={loggingOut}>
          {loggingOut ? 'Signing out...' : 'Sign out'}
        </button>
      </aside>

      <section className="dashboard-content">
        <header className="dashboard-header">
          <div>
            <p className="auth-kicker">Overview</p>
            <h1>Dashboard</h1>
          </div>
          <div className="user-avatar" title={profile?.email}>
            {profile?.email?.charAt(0).toUpperCase() || 'U'}
          </div>
        </header>

        {error && <div className="alert alert-error" role="alert">{error}</div>}

        <div className="stats-grid">
          <article className="stat-card">
            <span className="stat-label">Account</span>
            <strong>{profile?.email || 'Loading...'}</strong>
            <p>Signed-in user</p>
          </article>
          <article className="stat-card">
            <span className="stat-label">Access level</span>
            <strong>{profile?.role || 'USER'}</strong>
            <p>Current role</p>
          </article>
          <article className="stat-card">
            <span className="stat-label">Status</span>
            <strong className="status-active">Active</strong>
            <p>Session connected</p>
          </article>
        </div>

        <article className="activity-card">
          <h2>Account overview</h2>
          <dl>
            <div>
              <dt>Email</dt>
              <dd>{profile?.email || '-'}</dd>
            </div>
            <div>
              <dt>User ID</dt>
              <dd>{profile?.id || '-'}</dd>
            </div>
            <div>
              <dt>Role</dt>
              <dd>{profile?.role || '-'}</dd>
            </div>
          </dl>
        </article>
      </section>
    </main>
  )
}

export default Dashboard
