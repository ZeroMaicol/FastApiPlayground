import { useState, type SubmitEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { registerUser } from '../services/authService'
import axios from 'axios'

function Register() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [organizationName, setOrganizationName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (password != confirmPassword) {
      setError('La password di conferma non corrisponde a quella inserita')
      return
    }
    if (password.length < 8 || password.length > 128) {
      setError('La password deve contenere tra 8 e 128 caratteri.')
      return
    }
    setLoading(true)
    try {
      await registerUser({ email, password, organization_name: organizationName })
      navigate('/login')
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 409) {
        setError('Questa email è già registrata.')
        } else if (error.response?.status === 422) {
          const details = error.response.data.detail
          setError(
            Array.isArray(details)
              ? details.map((item) => {
                  if (item.loc.includes('email')) {
                    return 'Inserisci un indirizzo email valido.'
                  }

                  return item.msg.replace('Value error, ', '')
                }).join(' ')
              : 'Dati non validi.'
          )
        } else {
          setError('Errore durante la registrazione. Riprova.')
        }
      } else {
        setError('Errore imprevisto.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1>Register</h1>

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
        <div>
          <label htmlFor="confirmPassword">Conferma password</label>
          <input
            id="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="organizationName">Organization name</label>
          <input
            id="organizationName"
            type="text"
            value={organizationName}
            onChange={(event) => setOrganizationName(event.target.value)}
            required
          />
        </div>

        {error && <p>{error}</p>}

        <button type="submit" disabled={loading}>
          {loading ? 'Registrazione in corso...' : 'Registrati'}
        </button>
      </form>
    </div>
  )
}

export default Register