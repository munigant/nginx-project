import { useEffect, useState } from 'react'

function Admin({ user, navigate, setUser }) {
  const [message, setMessage] = useState('')
  const [users, setUsers] = useState([])
  const [loadingUsers, setLoadingUsers] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [updatingRoleId, setUpdatingRoleId] = useState(null)
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => {
    let active = true

    async function loadAdminData() {
      try {
        const [dashboardResponse, usersResponse] = await Promise.all([
          fetch('/api/users/admin/dashboard', { credentials: 'include' }),
          fetch('/api/users/admin/users', { credentials: 'include' }),
        ])

        const dashboardData = await dashboardResponse.json().catch(() => ({}))
        const usersData = await usersResponse.json().catch(() => ({}))

        if (!dashboardResponse.ok) {
          throw new Error(dashboardData.message || 'Admin access denied.')
        }
        if (!usersResponse.ok) {
          throw new Error(usersData.message || 'Unable to retrieve users.')
        }

        if (active) {
          setMessage(dashboardData.message)
          setUsers(Array.isArray(usersData.users) ? usersData.users : [])
        }
      } catch (requestError) {
        if (active) setError(requestError.message)
      } finally {
        if (active) setLoadingUsers(false)
      }
    }

    loadAdminData()

    return () => {
      active = false
    }
  }, [])

  const updateUserRole = async (userId, role) => {
    setError('')
    setSuccess('')
    setUpdatingRoleId(userId)

    try {
      const response = await fetch(`/api/users/admin/users/${userId}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ role }),
      })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.message || 'Unable to update user role.')
      }

      setUsers((currentUsers) =>
        currentUsers.map((listedUser) =>
          listedUser.id === userId
            ? { ...listedUser, role: data.user.role }
            : listedUser
        )
      )
      setSuccess(`Role updated to ${data.user.role}.`)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setUpdatingRoleId(null)
    }
  }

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
        <nav aria-label="Admin navigation">
          <button type="button" className="nav-item" onClick={() => navigate('/dashboard')}>
            Dashboard
          </button>
          <button type="button" className="nav-item active">Admin</button>
        </nav>
        <button type="button" className="logout-button" onClick={logout} disabled={loggingOut}>
          {loggingOut ? 'Signing out...' : 'Sign out'}
        </button>
      </aside>

      <section className="dashboard-content">
        <header className="dashboard-header">
          <div>
            <p className="auth-kicker">Administration</p>
            <h1>Admin page</h1>
          </div>
          <div className="user-avatar" title={user?.email}>
            {user?.email?.charAt(0).toUpperCase() || 'A'}
          </div>
        </header>

        {error && <div className="alert alert-error" role="alert">{error}</div>}
        {success && <div className="alert alert-success" role="status">{success}</div>}

        <article className="activity-card admin-card">
          <span className="admin-icon" aria-hidden="true">A</span>
          <div>
            <h2>{message || 'Verifying admin access...'}</h2>
            <p>You can view this page because your account has the ADMIN role.</p>
          </div>
        </article>

        <div className="stats-grid">
          <article className="stat-card">
            <span className="stat-label">Administrator</span>
            <strong>{user?.email || '-'}</strong>
            <p>Admin account</p>
          </article>
          <article className="stat-card">
            <span className="stat-label">Registered users</span>
            <strong>{loadingUsers ? 'Loading...' : users.length}</strong>
            <p>Accounts in MongoDB</p>
          </article>
          <article className="stat-card">
            <span className="stat-label">Security</span>
            <strong className="status-active">Verified</strong>
            <p>JWT authentication</p>
          </article>
        </div>

        <article className="activity-card users-table-card">
          <div className="table-heading">
            <div>
              <h2>All users</h2>
              <p>User accounts registered in the system</p>
            </div>
            <span className="table-count">{users.length} users</span>
          </div>

          {loadingUsers ? (
            <p className="table-state">Loading users...</p>
          ) : users.length === 0 ? (
            <p className="table-state">No registered users found.</p>
          ) : (
            <div className="table-scroll">
              <table className="users-table">
                <thead>
                  <tr>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>User ID</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((listedUser) => (
                    <tr key={listedUser.id}>
                      <td data-label="Email">
                        <div className="table-user">
                          <span className="table-avatar">
                            {listedUser.email?.charAt(0).toUpperCase() || 'U'}
                          </span>
                          <strong>{listedUser.email}</strong>
                        </div>
                      </td>
                      <td data-label="Role">
                        {listedUser.id === user?.id ? (
                          <span className={`role-badge role-${listedUser.role?.toLowerCase()}`}>
                            {listedUser.role}
                          </span>
                        ) : (
                          <select
                            className="role-select"
                            aria-label={`Change role for ${listedUser.email}`}
                            value={listedUser.role}
                            disabled={updatingRoleId === listedUser.id}
                            onChange={(event) => updateUserRole(listedUser.id, event.target.value)}
                          >
                            <option value="USER">USER</option>
                            <option value="MANAGER">MANAGER</option>
                            <option value="ADMIN">ADMIN</option>
                          </select>
                        )}
                      </td>
                      <td data-label="Status">
                        <span className={listedUser.disabled ? 'status-disabled' : 'status-active'}>
                          {listedUser.disabled ? 'Disabled' : 'Active'}
                        </span>
                      </td>
                      <td data-label="Created">
                        {listedUser.createdAt
                          ? new Date(listedUser.createdAt).toLocaleDateString()
                          : '-'}
                      </td>
                      <td data-label="User ID" className="table-id">
                        {listedUser.id}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>
      </section>
    </main>
  )
}

export default Admin
