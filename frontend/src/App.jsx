import { useCallback, useEffect, useState } from 'react'
import './App.css'
import Login from './pages/Login.jsx'
import Registration from './pages/Registration.jsx'
import Dashboard from './pages/dashboard.jsx'
import Admin from './pages/Admin.jsx'

function App() {
  const [path, setPath] = useState(window.location.pathname)
  const [user, setUser] = useState(null)
  const [sessionChecked, setSessionChecked] = useState(false)

  const navigate = useCallback((nextPath) => {
    window.history.pushState({}, '', nextPath)
    setPath(nextPath)
  }, [])

  useEffect(() => {
    const handlePopState = () => setPath(window.location.pathname)
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    let active = true

    async function checkSession() {
      try {
        const response = await fetch('/api/users/profile', {
          credentials: 'include',
        })

        if (!response.ok) throw new Error('Not authenticated')

        const data = await response.json()
        if (active) setUser(data.user)
      } catch {
        if (active) setUser(null)
      } finally {
        if (active) setSessionChecked(true)
      }
    }

    checkSession()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!sessionChecked) return

    const protectedPaths = ['/dashboard', '/admin']
    if (protectedPaths.includes(path) && !user) {
      navigate('/login')
    }

    if (path === '/admin' && user && user.role !== 'ADMIN') {
      navigate('/dashboard')
    }

    if (!protectedPaths.includes(path) && path !== '/login' && path !== '/register' && path !== '/admin/login') {
      navigate(user ? '/dashboard' : '/login')
    }
  }, [navigate, path, sessionChecked, user])

  if (!sessionChecked) {
    return (
      <main className="app-loading" aria-live="polite">
        <div className="loading-spinner" />
        <p>Checking your session...</p>
      </main>
    )
  }

  if (path === '/register') {
    return <Registration navigate={navigate} />
  }

  if (path === '/admin/login') {
    return <Login navigate={navigate} onLogin={setUser} isAdminLogin />
  }

  if (path === '/dashboard') {
    if (!user) return <Login navigate={navigate} onLogin={setUser} />
    return <Dashboard user={user} navigate={navigate} setUser={setUser} />
  }

  if (path === '/admin') {
    if (!user) return <Login navigate={navigate} onLogin={setUser} />
    if (user.role !== 'ADMIN') return <Dashboard user={user} navigate={navigate} setUser={setUser} />
    return <Admin user={user} navigate={navigate} setUser={setUser} />
  }

  return (
    <Login
      navigate={navigate}
      onLogin={setUser}
    />
  )
}

export default App
