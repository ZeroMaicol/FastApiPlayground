import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { loginUser } from '../services/authService'
import axios from 'axios'

function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const [message] = useState<string | null>(
    location.state?.message ?? null
  )
  useEffect(() => {
    if (message) {
      navigate(location.pathname, {
        replace: true,
        state: null,
      })
    }
  }, [])
  const { login, isAuthenticated, loading: authLoading } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const user = await loginUser({ email, password })
      login(user)
      navigate('/dashboard')
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          setError('Email o password non corrette.')
        } else if (!error.response) {
          setError('Impossibile raggiungere il server. Controlla la connessione.')
        } else {
          setError('Si è verificato un errore. Riprova.')
        }
      } else {
        setError('Errore imprevisto.')
      }
    } finally {
      setLoading(false)
    }
  }
  
  if (authLoading) {
    return <p>Caricamento...</p>
  }

  if (isAuthenticated && !message) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div>
      <h1>Login</h1>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>
        {message && <p>{message}</p>}
        {error && <p>{error}</p>}

        <button type="submit" disabled={loading}>
          {loading ? 'Accesso in corso...' : 'Accedi'}
        </button>
      </form>
      <p>
        Non hai un account? <Link to="/register">Registrati</Link>
      </p>
    </div>
  )
}

export default Login