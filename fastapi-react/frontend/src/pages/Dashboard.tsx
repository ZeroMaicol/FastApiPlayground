import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useEffect, useState, type SubmitEvent } from 'react'
import { getMyOrganization } from '../services/organizationService'
import { updateMyOrganization, type Organization, type OrganizationUpdate } from '../services/organizationService'
import { getUsers, createEmployee, updateEmployee, deleteEmployee, updateMyProfile, type UserProfileUpdate } from '../services/userService'
import type { User } from '../services/userService'
import axios from 'axios'

function Dashboard() {
  const navigate = useNavigate()
  const { user, login, logout } = useAuth()
  const [organization, setOrganization] = useState<Organization | null>(null)
  const [organizationError, setOrganizationError] = useState(false)
  const [organizationName, setOrganizationName] = useState('')
  const [organizationUpdateError, setOrganizationUpdateError] = useState('')
  const [organizationUpdateSuccess, setOrganizationUpdateSuccess] = useState('')
  const [organizationUpdateLoading, setOrganizationUpdateLoading] = useState(false)

  const [users, setUsers] = useState<User[]>([])
  const [usersError, setUsersError] = useState(false)
  const [usersLoaded, setUsersLoaded] = useState(false)

  const [profileEmail, setProfileEmail] = useState(user?.email ?? '')
  const [profilePassword, setProfilePassword] = useState('')
  const [profileError, setProfileError] = useState('')
  const [profileSuccess, setProfileSuccess] = useState('')
  const [profileLoading, setProfileLoading] = useState(false)

  const [employeeEmail, setEmployeeEmail] = useState('')
  const [employeePassword, setEmployeePassword] = useState('')
  const [employeeError, setEmployeeError] = useState('')
  const [employeeSuccess, setEmployeeSuccess] = useState('')
  const [employeeLoading, setEmployeeLoading] = useState(false)

  const [editingUserId, setEditingUserId] = useState<number | null>(null)
  const [editEmployeeEmail, setEditEmployeeEmail] = useState('')
  const [editEmployeePassword, setEditEmployeePassword] = useState('')
  const [editEmployeeError, setEditEmployeeError] = useState('')
  const [editEmployeeSuccess, setEditEmployeeSuccess] = useState('')
  const [editEmployeeLoading, setEditEmployeeLoading] = useState(false)

  const [deleteEmployeeError, setDeleteEmployeeError] = useState('')
  const [deleteEmployeeLoading, setDeleteEmployeeLoading] = useState<number | null>(null)

  useEffect(() => {
    async function loadOrganization() {
      try {
        const data = await getMyOrganization()
        setOrganization(data)
        setOrganizationName(data.name)
      } catch (error) {
        console.error('Errore nel recupero organizzazione:', error)
        setOrganizationError(true)
      }
    }
    loadOrganization()
    if (user?.role !== 'admin') return
    async function loadUsers() {
      try {
        const data = await getUsers()
        setUsers(data)
      } catch (error) {
        console.error('Errore nel recupero utenti:', error)
        setUsersError(true)
      } finally {
        setUsersLoaded(true)
      }
    }
    loadUsers()
  }, [])

  async function handleUpdateOrganization(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    setOrganizationUpdateError('')
    setOrganizationUpdateSuccess('')

    if (!organizationName.trim()) {
      setOrganizationUpdateError('Il nome dell’organizzazione è obbligatorio.')
      return
    }

    setOrganizationUpdateLoading(true)

    try {
      const data: OrganizationUpdate = {
        name: organizationName.trim(),
      }

      const updatedOrganization = await updateMyOrganization(data)

      setOrganization(updatedOrganization)
      setOrganizationName(updatedOrganization.name)
      setOrganizationUpdateSuccess('Organizzazione aggiornata correttamente.')
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 422) {
          setOrganizationUpdateError('Il nome inserito non è valido.')
        } else if (!error.response) {
          setOrganizationUpdateError('Impossibile raggiungere il server.')
        } else {
          setOrganizationUpdateError('Errore durante l’aggiornamento dell’organizzazione.')
        }
      } else {
        setOrganizationUpdateError('Errore imprevisto.')
      }
    } finally {
      setOrganizationUpdateLoading(false)
    }
  }

  async function handleUpdateProfile(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    setProfileError('')
    setProfileSuccess('')

    if (!profileEmail.trim()) {
      setProfileError('L’email è obbligatoria.')
      return
    }

    if (
      profilePassword &&
      (profilePassword.length < 8 || profilePassword.length > 128)
    ) {
      setProfileError('La password deve contenere tra 8 e 128 caratteri.')
      return
    }

    setProfileLoading(true)

    try {
      const data: UserProfileUpdate = {
        email: profileEmail,
      }

      if (profilePassword) {
        data.password = profilePassword
      }
      const updatedUser = await updateMyProfile(data)
      if (profilePassword) {
        await handleLogout('Password aggiornata. Effettua nuovamente il login.')
        return
      }
      login(updatedUser)
      if (updatedUser.role === 'admin') {
        const updatedUsers = await getUsers()
        setUsers(updatedUsers)
      }
      setProfilePassword('')
      setProfileSuccess('Profilo aggiornato correttamente.')
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 409) {
          setProfileError('Questa email è già utilizzata.')
        } else if (error.response?.status === 422) {
          setProfileError('Email o password non valide.')
        } else if (!error.response) {
          setProfileError('Impossibile raggiungere il server.')
        } else {
          setProfileError('Errore durante l’aggiornamento del profilo.')
        }
      } else {
        setProfileError('Errore imprevisto.')
      }
    } finally {
      setProfileLoading(false)
    }
  }

  async function handleCreateEmployee(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    setEmployeeError('')
    setEmployeeSuccess('')
    setEmployeeLoading(true)

    try {
      await createEmployee({
        email: employeeEmail,
        password: employeePassword,
      })
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 409) {
          setEmployeeError('Questa email è già registrata.')
        } else if (error.response?.status === 422) {
          const details = error.response.data.detail

          setEmployeeError(
            Array.isArray(details)
              ? details.map((item) => {
                  if (item.loc.includes('email')) {
                    return 'Inserisci un indirizzo email valido.'
                  }
                  if (item.loc.includes('password')) {
                    return 'La password deve contenere tra 8 e 128 caratteri.'
                  }
                  return 'Dati non validi.'
                }).join(' ')
              : 'Dati non validi.'
          )
        } else if (!error.response) {
          setEmployeeError('Impossibile raggiungere il server. Controlla la connessione.')
        } else {
          setEmployeeError('Errore durante la creazione del dipendente.')
        }
      } else {
        setEmployeeError('Errore imprevisto.')
      }
      setEmployeeLoading(false)
      return
    }

    setEmployeeEmail('')
    setEmployeePassword('')
    setEmployeeSuccess('Dipendente creato correttamente.')

    try {
      const updatedUsers = await getUsers()
      setUsers(updatedUsers)
    } catch {
      setEmployeeError(
        'Dipendente creato, ma impossibile aggiornare la lista degli utenti.'
      )
    } finally {
      setEmployeeLoading(false)
    }
  }

  async function handleUpdateEmployee(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    if (editingUserId === null) return

    setEditEmployeeError('')
    setEditEmployeeSuccess('')
    setEditEmployeeLoading(true)

    const data = {
      email: editEmployeeEmail,
      ...(editEmployeePassword && { password: editEmployeePassword }),
    }

    try {
      await updateEmployee(editingUserId, data)

      setEditEmployeeSuccess('Dipendente aggiornato correttamente.')
      setEditEmployeePassword('')

      const updatedUsers = await getUsers()
      setUsers(updatedUsers)

      setEditingUserId(null)
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 409) {
          setEditEmployeeError('Questa email è già utilizzata.')
        } else if (error.response?.status === 422) {
          setEditEmployeeError('Email o password non valide.')
        } else if (!error.response) {
          setEditEmployeeError('Impossibile raggiungere il server.')
        } else {
          setEditEmployeeError('Errore durante l’aggiornamento del dipendente.')
        }
      } else {
        setEditEmployeeError('Errore imprevisto.')
      }
    } finally {
      setEditEmployeeLoading(false)
    }
  }

  async function handleDeleteEmployee(userId: number) {
    const confirmed = window.confirm(
      'Sei sicuro di voler eliminare questo dipendente?'
    )

    if (!confirmed) return

    setDeleteEmployeeError('')
    setDeleteEmployeeLoading(userId)

    try {
      await deleteEmployee(userId)

      const updatedUsers = await getUsers()
      setUsers(updatedUsers)
    } catch {
      setDeleteEmployeeError(
        'Errore durante l’eliminazione del dipendente.'
      )
    } finally {
      setDeleteEmployeeLoading(null)
    }
  }

  async function handleLogout(message?: string) {
    navigate('/login', {
      replace: true,
      state: message ? { message } : undefined,
    })
    await logout()
  }

  const organizationLoading = organization === null && !organizationError
  const usersLoading = !usersLoaded && !usersError
  
  return (
    <div>
      <h1>Dashboard</h1>

      {user && (
        <div>
          <h2>Benvenuto, {user.email}</h2>
          <p>ID utente: {user.id}</p>
          <p>Ruolo: {user.role}</p>
        </div>
      )}
      {organizationLoading && <p>Caricamento organizzazione...</p>}
      {organizationError && (
        <p>Impossibile caricare i dati dell'organizzazione.</p>
      )}
      {organization && (
        <div>
          <h2>La tua organizzazione</h2>

          <p>Nome: {organization.name}</p>
          <p>ID: {organization.id}</p>

          {user?.role === 'admin' && (
            <form onSubmit={handleUpdateOrganization}>
              <h3>Modifica organizzazione</h3>

              <input
                type="text"
                value={organizationName}
                onChange={(event) => setOrganizationName(event.target.value)}
              />

              <button type="submit" disabled={organizationUpdateLoading}>
                {organizationUpdateLoading ? 'Salvataggio...' : 'Salva modifiche'}
              </button>

              {organizationUpdateError && <p>{organizationUpdateError}</p>}
              {organizationUpdateSuccess && <p>{organizationUpdateSuccess}</p>}
            </form>
          )}
        </div>
      )}
      <section>
        <h2>Il mio profilo</h2>

        <form onSubmit={handleUpdateProfile}>
          <div>
            <label htmlFor="profileEmail">Email</label>
            <input
              id="profileEmail"
              type="email"
              value={profileEmail}
              onChange={(event) => setProfileEmail(event.target.value)}
              required
            />
          </div>

          <div>
            <label htmlFor="profilePassword">Nuova password</label>
            <input
              id="profilePassword"
              type="password"
              value={profilePassword}
              onChange={(event) => setProfilePassword(event.target.value)}
              placeholder="Lascia vuoto per non modificarla"
            />
          </div>

          {profileError && <p>{profileError}</p>}
          {profileSuccess && <p>{profileSuccess}</p>}

          <button type="submit" disabled={profileLoading}>
            {profileLoading ? 'Salvataggio...' : 'Aggiorna profilo'}
          </button>
        </form>
      </section>

      {user?.role === 'admin' && (
        <div>
          <h2>Pannello amministratore</h2>
          <p>Totale utenti: {users.length}</p>
          <p>
            Admin: {users.filter((item) => item.role === 'admin').length}
          </p>

          <p>
            Employee: {users.filter((item) => item.role === 'employee').length}
          </p>
          {usersError && (<p>Impossibile caricare gli utenti.</p>)}
          {usersLoading && <p>Caricamento utenti...</p>}
          {usersLoaded && !usersError && users.length === 0 && (
            <p>Non ci sono utenti da visualizzare.</p>
          )}
          <h2>Crea un dipendente</h2>
          <form onSubmit={handleCreateEmployee}>
            <div>
              <label htmlFor="employee-email">Email</label>
              <input
                id="employee-email"
                type="email"
                required
                value={employeeEmail}
                onChange={(event) => setEmployeeEmail(event.target.value)}
              />
            </div>

            <div>
              <label htmlFor="employee-password">Password</label>
              <input
                id="employee-password"
                type="password"
                required
                value={employeePassword}
                onChange={(event) => setEmployeePassword(event.target.value)}
              />
            </div>

            {employeeError && <p>{employeeError}</p>}
            {employeeSuccess && <p>{employeeSuccess}</p>}

            <button type="submit" disabled={employeeLoading}>
              {employeeLoading ? 'Creazione in corso...' : 'Crea dipendente'}
            </button>
          </form>
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Email</th>
                <th>Ruolo</th>
                <th>Azioni</th>
              </tr>
            </thead>

            <tbody>
              {users.map((item) => (
                <tr key={item.id}>
                  <td>{item.id}</td>
                  <td>{item.email}</td>
                  <td>{item.role}</td>
                  <td>
                    {item.role === 'employee' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingUserId(item.id)
                            setEditEmployeeEmail(item.email)
                            setEditEmployeePassword('')
                            setEditEmployeeError('')
                            setEditEmployeeSuccess('')
                          }}
                        >
                          Modifica
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteEmployee(item.id)}
                          disabled={deleteEmployeeLoading === item.id}
                        >
                          {deleteEmployeeLoading === item.id ? 'Eliminazione...' : 'Elimina'}
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {deleteEmployeeError && <p>{deleteEmployeeError}</p>}
          {editingUserId !== null && (
            <div className="modal-overlay">
            <div className="modal-content">
              <h3>Modifica dipendente</h3>
              <form onSubmit={handleUpdateEmployee}>
                <div>
                  <label htmlFor="edit-employee-email">Email</label>
                  <input
                    id="edit-employee-email"
                    type="email"
                    required
                    value={editEmployeeEmail}
                    onChange={(event) => setEditEmployeeEmail(event.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="edit-employee-password">
                    Nuova password
                  </label>
                  <input
                    id="edit-employee-password"
                    type="password"
                    value={editEmployeePassword}
                    onChange={(event) => setEditEmployeePassword(event.target.value)}
                    placeholder="Lascia vuoto per non modificarla"
                  />
                </div>
                {editEmployeeError && <p>{editEmployeeError}</p>}
                {editEmployeeSuccess && <p>{editEmployeeSuccess}</p>}
                <button type="submit" disabled={editEmployeeLoading}>
                  {editEmployeeLoading ? 'Salvataggio...' : 'Salva modifiche'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingUserId(null)}
                  disabled={editEmployeeLoading}
                >
                  Annulla
                </button>
              </form>
            </div>
            </div>
          )}
        </div>
      )}
      {user?.role === 'employee' && (
        <div>
          <h2>Pannello dipendente</h2>
        </div>
      )}
      <button onClick={() => handleLogout("Hai effettuato il logout.")}>
        Logout
      </button>
    </div>
  )
}

export default Dashboard