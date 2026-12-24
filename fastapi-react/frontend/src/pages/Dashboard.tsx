import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getUsers } from '../services/userService'
import OrganizationSection from '../components/dashboard/OrganizationSection'
import ProfileSection from '../components/dashboard/ProfileSection'
import UserSection from '../components/dashboard/UserSection'
import { useOrganization } from '../hooks/useOrganization'
import { useProfile } from '../hooks/useProfile'
import { useUser } from '../hooks/useUser'

function Dashboard() {
  const navigate = useNavigate()
  const { user, login, logout } = useAuth()
  const {
    users,
    setUsers,
    customers,
    setCustomers,
    usersError,
    usersLoaded,
    employeeEmail,
    setEmployeeEmail,
    employeePassword,
    setEmployeePassword,
    employeeError,
    employeeSuccess,
    employeeLoading,
    editingUserId,
    setEditingUserId,
    editEmployeeEmail,
    setEditEmployeeEmail,
    editEmployeePassword,
    setEditEmployeePassword,
    editEmployeeError,
    setEditEmployeeError,
    editEmployeeSuccess,
    setEditEmployeeSuccess,
    editEmployeeLoading,
    deleteEmployeeError,
    deleteEmployeeLoading,
    handleCreateEmployee,
    handleUpdateEmployee,
    handleDeleteEmployee,
  } = useUser(user?.role === 'admin')
  const {
    organization,
    organizationError,
    organizationName,
    setOrganizationName,
    organizationUpdateError,
    organizationUpdateSuccess,
    organizationUpdateLoading,
    handleUpdateOrganization
  } = useOrganization()

  const {
    profileEmail,
    setProfileEmail,
    profilePassword,
    setProfilePassword,
    profileError,
    profileSuccess,
    profileLoading,
    handleUpdateProfile
  } = useProfile({
    login,
    handleLogout,
    refreshUsers,
  }, user?.email ?? '')


  async function refreshUsers() {
    const updatedUsers = await getUsers()
    setUsers(updatedUsers)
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
          customers={customers}
          setCustomers={setCustomers}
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