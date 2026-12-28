import { useAuth } from '../context/AuthContext'
import OrganizationSection from '../components/dashboard/OrganizationSection'
import UserSection from '../components/dashboard/UserSection'
import { useOrganization } from '../hooks/useOrganization'
import { useUser } from '../hooks/useUser'
import { Box, Text, Heading } from '@chakra-ui/react'
import EmployeeDashboard from '../components/dashboard/EmployeeDashboard'

function Dashboard() {
  const { user } = useAuth()
  const {
    users,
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

  const organizationLoading = organization === null && !organizationError
  const usersLoading = !usersLoaded && !usersError

  return (
    <div>
      {user && (
        <Box mb={6}>
          <Heading size="xl">
            Benvenuto, {user.email}
          </Heading>
          <Text color="fg.muted">
            Ecco una panoramica della tua attività.
          </Text>
        </Box>
      )}
      <Box mt={6}>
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
      </Box>
      <Box mt={6}>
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
      </Box>
      {user?.role === 'employee' && (
        <EmployeeDashboard/>
      )}
    </div>
  )
}

export default Dashboard