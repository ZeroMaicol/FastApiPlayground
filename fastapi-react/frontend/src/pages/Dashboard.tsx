import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Dashboard() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  async function handleLogout() {
    await logout()
    navigate('/login')
  }

  return (
    <div>
      <h1>Dashboard</h1>

      {user && <p>Benvenuto, {user.email}</p>}

      <button onClick={handleLogout}>
        Logout
      </button>
    </div>
  )
}

export default Dashboard