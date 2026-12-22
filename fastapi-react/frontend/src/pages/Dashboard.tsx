import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useEffect, useState, type SubmitEvent } from 'react'
import { getMyOrganization } from '../services/organizationService'
import { updateMyOrganization, type Organization, type OrganizationUpdate } from '../services/organizationService'
import { getUsers, createEmployee, updateEmployee, deleteEmployee, updateMyProfile, type UserProfileUpdate } from '../services/userService'
import type { User } from '../services/userService'
import axios from 'axios'
import OrganizationSection from '../components/dashboard/OrganizationSection'
import ProfileSection from '../components/dashboard/ProfileSection'
import UserSection from '../components/dashboard/UserSection'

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
        <OrganizationSection
          organization={organization}
          organizationName={organizationName}
          setOrganizationName={setOrganizationName}
          organizationUpdateError={organizationUpdateError}
          organizationUpdateSuccess={organizationUpdateSuccess}
          organizationUpdateLoading={organizationUpdateLoading}
          onUpdateOrganization={handleUpdateOrganization}
          isAdmin={user?.role === 'admin'}
        />
      )}
      <ProfileSection
        profileEmail={profileEmail}
        setProfileEmail={setProfileEmail}
        profilePassword={profilePassword}
        setProfilePassword={setProfilePassword}
        profileError={profileError}
        profileSuccess={profileSuccess}
        profileLoading={profileLoading}
        onUpdateProfile={handleUpdateProfile}
      />
      {user?.role === 'admin' && (
        <UserSection
          users={users}
          usersError={usersError}
          usersLoading={usersLoading}
          usersLoaded={usersLoaded}
          employeeEmail={employeeEmail}
          setEmployeeEmail={setEmployeeEmail}
          employeePassword={employeePassword}
          setEmployeePassword={setEmployeePassword}
          employeeError={employeeError}
          employeeSuccess={employeeSuccess}
          employeeLoading={employeeLoading}
          onCreateEmployee={handleCreateEmployee}
          editingUserId={editingUserId}
          setEditingUserId={setEditingUserId}
          editEmployeeEmail={editEmployeeEmail}
          setEditEmployeeEmail={setEditEmployeeEmail}
          editEmployeePassword={editEmployeePassword}
          setEditEmployeePassword={setEditEmployeePassword}
          editEmployeeError={editEmployeeError}
          setEditEmployeeError={setEditEmployeeError}
          editEmployeeSuccess={editEmployeeSuccess}
          setEditEmployeeSuccess={setEditEmployeeSuccess}
          editEmployeeLoading={editEmployeeLoading}
          onUpdateEmployee={handleUpdateEmployee}
          deleteEmployeeError={deleteEmployeeError}
          deleteEmployeeLoading={deleteEmployeeLoading}
          onDeleteEmployee={handleDeleteEmployee}
        />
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