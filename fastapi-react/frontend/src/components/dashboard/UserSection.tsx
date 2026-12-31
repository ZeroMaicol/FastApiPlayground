import type { SubmitEvent } from 'react'
import type { User } from '../../services/userService'
import type { Customer } from '../../services/customerService'
import { useState } from 'react'
import { Dialog, Portal, Button, Text, Stack, Box, Badge, SimpleGrid, Input, Table, HStack } from '@chakra-ui/react'
import CustomerDetails from '../customers/CustomerDetails'
import { assignCustomer } from '../../services/customerService'


export type UserSectionProps = {
  users: User[]
  customers: Customer[]
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>
  usersError: boolean
  usersLoading: boolean
  usersLoaded: boolean

  employeeEmail: string
  setEmployeeEmail: (value: string) => void
  employeePassword: string
  setEmployeePassword: (value: string) => void
  employeeError: string
  employeeSuccess: string
  employeeLoading: boolean
  onCreateEmployee: (event: SubmitEvent<HTMLFormElement>) => void

  editingUserId: number | null
  setEditingUserId: (id: number | null) => void
  editEmployeeEmail: string
  setEditEmployeeEmail: (value: string) => void
  editEmployeePassword: string
  setEditEmployeePassword: (value: string) => void
  editEmployeeError: string
  setEditEmployeeError: (value: string) => void
  editEmployeeSuccess: string
  setEditEmployeeSuccess: (value: string) => void
  editEmployeeLoading: boolean
  onUpdateEmployee: (event: SubmitEvent<HTMLFormElement>) => void

  deleteEmployeeError: string
  deleteEmployeeLoading: number | null
  onDeleteEmployee: (id: number) => void
}
export default function UserSection({
  users,
  customers,
  setCustomers,
  usersError,
  usersLoading,
  usersLoaded,
  employeeEmail,
  setEmployeeEmail,
  employeePassword,
  setEmployeePassword,
  employeeError,
  employeeSuccess,
  employeeLoading,
  onCreateEmployee,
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
  onUpdateEmployee,
  deleteEmployeeError,
  deleteEmployeeLoading,
  onDeleteEmployee,
}: UserSectionProps) {
  const [selectedEmployee, setSelectedEmployee] = useState<User | null>(null)
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [employeeToDelete, setEmployeeToDelete] = useState<User | null>(null)

  const employeeCustomers = (userId: number) =>
    customers.filter(customer => customer.assigned_user_id === userId).length
  const selectedEmployeeCustomers = customers.filter(
    customer => customer.assigned_user_id === selectedEmployee?.id
  )
  function handleCustomerUpdated(updatedCustomer: Customer) {
    setCustomers((prevCustomers) =>
      prevCustomers.map((customer) =>
        customer.id === updatedCustomer.id
          ? updatedCustomer
          : customer
      )
    )
    setSelectedCustomer(updatedCustomer)
  }
  function handleCustomerDeleted(customerId: number) {
    setCustomers(prevCustomers =>
      prevCustomers.filter(customer => customer.id !== customerId)
    )
    setSelectedCustomer(null)
  }
  async function handleCustomerAssigned(
    customerId: number,
    userId: number | null
  ) {
    const updatedCustomer = await assignCustomer(customerId, userId)

    setCustomers((prevCustomers) =>
      prevCustomers.map((customer) =>
        customer.id === updatedCustomer.id
          ? updatedCustomer
          : customer
      )
    )

    setSelectedCustomer(updatedCustomer)
    return updatedCustomer
  }
  return (
    <Stack gap={6} width="100%" minW="0">
      <Stack gap={6}>
        <Box>
          <Text fontSize="2xl" fontWeight="bold">
            Gestione dipendenti
          </Text>
          <Text color="fg.muted" fontSize="sm">
            Gestisci gli utenti e le assegnazioni dei clienti.
          </Text>
        </Box>
        {usersError && (<p>Impossibile caricare gli utenti.</p>)}
        {usersLoading && <p>Caricamento utenti...</p>}
        {usersLoaded && !usersError && users.length === 0 && (
          <p>Non ci sono utenti da visualizzare.</p>
        )}
        <SimpleGrid columns={{ base: 1, sm: 3 }} gap={4}>
          <Box
            p={{ base: 3, md: 5 }}
            borderWidth="1px"
            borderRadius="lg"
            bg="#252525"
            color="#f5f5f5"
            borderColor="#444"
          >
            <Text color="fg.muted" fontSize="sm">
              Utenti totali
            </Text>
            <Text fontSize="2xl" fontWeight="bold">
              {users.length}
            </Text>
          </Box>

          <Box
            p={{ base: 3, md: 5 }}
            borderWidth="1px"
            borderRadius="lg"
            bg="#252525"
            color="#f5f5f5"
            borderColor="#444"
          >
            <Text color="fg.muted" fontSize="sm">
              Admin
            </Text>
            <Text fontSize="2xl" fontWeight="bold">
              {users.filter((item) => item.role === 'admin').length}
            </Text>
          </Box>

          <Box
            p={{ base: 3, md: 5 }}
            borderWidth="1px"
            borderRadius="lg"
            bg="#252525"
            color="#f5f5f5"
            borderColor="#444"
          >
            <Text color="fg.muted" fontSize="sm">
              Dipendenti
            </Text>
            <Text fontSize="2xl" fontWeight="bold">
              {users.filter((item) => item.role === 'employee').length}
            </Text>
          </Box>
        </SimpleGrid>
      </Stack >
      <Box
        p={{ base: 3, md: 5 }}
        borderWidth="1px"
        borderRadius="lg"
        bg="#252525"
        color="#f5f5f5"
        borderColor="#444"
        width="100%"
        minW="0"
      >
        <Stack gap={4}>
          <Box>
            <Text fontSize="lg" fontWeight="semibold">
              Nuovo dipendente
            </Text>
            <Text color="fg.muted" fontSize="sm">
              Inserisci le credenziali per creare un nuovo account.
            </Text>
          </Box>

          <form onSubmit={onCreateEmployee}>
            <Stack gap={3}>
              <Box>
                <Text mb={1} fontSize="sm" fontWeight="medium">
                  Email
                </Text>
                <Input
                  type="email"
                  required
                  value={employeeEmail}
                  onChange={(event) => setEmployeeEmail(event.target.value)}
                  placeholder="nome@azienda.it"
                />
              </Box>

              <Box>
                <Text mb={1} fontSize="sm" fontWeight="medium">
                  Password
                </Text>
                <Input
                  type="password"
                  required
                  value={employeePassword}
                  onChange={(event) => setEmployeePassword(event.target.value)}
                  placeholder="Inserisci una password"
                />
              </Box>

              {employeeError && (
                <Text color="red.500" fontSize="sm">
                  {employeeError}
                </Text>
              )}

              {employeeSuccess && (
                <Text color="green.500" fontSize="sm">
                  {employeeSuccess}
                </Text>
              )}

              <Box>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={employeeLoading}
                >
                  {employeeLoading ? 'Creazione in corso...' : 'Crea dipendente'}
                </Button>
              </Box>
            </Stack>
          </form>
        </Stack>
      </Box>

      <Box
        p={{ base: 3, md: 5 }}
        borderWidth="1px"
        borderRadius="lg"
        bg="#252525"
        color="#f5f5f5"
        borderColor="#444"
      >
        <Stack gap={4}>
          <Box>
            <Text fontSize="lg" fontWeight="semibold">
              Dipendenti registrati
            </Text>
            <Text color="fg.muted" fontSize="sm">
              Gestisci gli account e visualizza i clienti assegnati.
            </Text>
          </Box>
          <Box width="100%" overflowX="auto">
            <Table.Root
              size="sm"
              variant="outline"
              colorPalette="blue"
              bg="#252525"
              color="#f5f5f5"
              minW="650px"
            >
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeader>ID</Table.ColumnHeader>
                  <Table.ColumnHeader>Email</Table.ColumnHeader>
                  <Table.ColumnHeader>Ruolo</Table.ColumnHeader>
                  <Table.ColumnHeader>Clienti assegnati</Table.ColumnHeader>
                  <Table.ColumnHeader>Azioni</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>

              <Table.Body>
                {users.map((item) => (
                  <Table.Row
                    key={item.id}
                  >
                    <Table.Cell>{item.id}</Table.Cell>
                    <Table.Cell>{item.email}</Table.Cell>
                    <Table.Cell>{item.role}</Table.Cell>
                    <Table.Cell>{item.role === 'employee' ? (
                      <Button
                        onClick={() => setSelectedEmployee(item)}
                        variant="secondary"
                        type="button"
                      >
                        {employeeCustomers(item.id)}
                      </Button>
                    ) : (
                      '-'
                    )}</Table.Cell>
                    <Table.Cell>
                      {item.role === 'employee' && (
                        <HStack gap={2}>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setEditingUserId(item.id)
                              setEditEmployeeEmail(item.email)
                              setEditEmployeePassword('')
                              setEditEmployeeError('')
                              setEditEmployeeSuccess('')
                            }}
                          >
                            Modifica
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => setEmployeeToDelete(item)}
                            disabled={deleteEmployeeLoading === item.id}
                          >
                            {deleteEmployeeLoading === item.id ? 'Eliminazione...' : 'Elimina'}
                          </Button>
                        </HStack>
                      )}
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </Box>
        </Stack>
      </Box>
      <Dialog.Root
        role="alertdialog"
        open={employeeToDelete !== null}
        onOpenChange={(details) => {
          if (!details.open) {
            setEmployeeToDelete(null)
          }
        }}
      >
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner>
            <Dialog.Content>
              <Dialog.Header>
                <Dialog.Title>
                  Elimina dipendente
                </Dialog.Title>
              </Dialog.Header>

              <Dialog.Body>
                <Text>
                  Sei sicuro di voler eliminare il dipendente{' '}
                  <strong>{employeeToDelete?.email}</strong>?
                  Questa operazione non può essere annullata.
                </Text>
              </Dialog.Body>

              <Dialog.Footer>
                <Button
                  variant="secondary"
                  onClick={() => setEmployeeToDelete(null)}
                >
                  Annulla
                </Button>

                <Button
                  variant="danger"
                  disabled={
                    employeeToDelete !== null &&
                    deleteEmployeeLoading === employeeToDelete.id
                  }
                  onClick={() => {
                    if (!employeeToDelete) return

                    onDeleteEmployee(employeeToDelete.id)
                    setEmployeeToDelete(null)
                  }}
                >
                  Conferma eliminazione
                </Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
      <Dialog.Root
        open={selectedCustomer !== null}
        onOpenChange={(e) => {
          if (!e.open) setSelectedCustomer(null)
        }}
      >
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner>
            <Dialog.Content>
              <Dialog.Header>
                <Dialog.Title>Dettagli cliente</Dialog.Title>
              </Dialog.Header>

              <Dialog.Body>
                {selectedCustomer && (
                  <CustomerDetails
                    customer={selectedCustomer}
                    onCustomerUpdated={handleCustomerUpdated}
                    onCustomerAssigned={handleCustomerAssigned}
                    onCustomerDeleted={handleCustomerDeleted}
                  />
                )}
              </Dialog.Body>

              <Dialog.Footer>
                <Button
                  variant="secondary"
                  onClick={() => setSelectedCustomer(null)}
                >
                  Chiudi
                </Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
      {selectedEmployee && (
        <Dialog.Root
          open={selectedEmployee !== null && selectedCustomer === null}
          onOpenChange={(e) => {
            if (!e.open && selectedCustomer === null) {
              setSelectedEmployee(null)
            }
          }}
        >
          <Portal>
            <Dialog.Backdrop />
            <Dialog.Positioner>
              <Dialog.Content>
                <Dialog.Header>
                  <Dialog.Title>
                    Clienti assegnati a {selectedEmployee?.email}
                  </Dialog.Title>
                </Dialog.Header>

                <Dialog.Body>
                  {selectedEmployeeCustomers.length === 0 ? (
                    <Text>Nessun cliente assegnato.</Text>
                  ) : (
                    <Stack gap={3}>
                      {selectedEmployeeCustomers.map((customer) => (
                        <Box
                          key={customer.id}
                          p={{ base: 3, md: 5 }}
                          borderWidth="1px"
                          borderRadius="md"
                          cursor="pointer"
                          onClick={() => setSelectedCustomer(customer)}
                        >
                          <Text fontWeight="bold">
                            {customer.customer_type === 'individual'
                              ? `${customer.first_name} ${customer.last_name}`
                              : customer.business_name}
                          </Text>

                          <Text fontSize="sm" color="fg.muted">
                            {customer.email}
                          </Text>

                          <Badge colorPalette={customer.customer_type === 'individual' ? 'blue' : 'purple'}>
                            {customer.customer_type === 'individual'
                              ? 'Persona fisica'
                              : 'Azienda'}
                          </Badge>
                        </Box>
                      ))}
                    </Stack>
                  )}
                </Dialog.Body>

                <Dialog.Footer>
                  <Button
                    variant="secondary"
                    onClick={() => setSelectedEmployee(null)}
                  >
                    Chiudi
                  </Button>
                </Dialog.Footer>
              </Dialog.Content>
            </Dialog.Positioner>
          </Portal>
        </Dialog.Root>
      )}
      {deleteEmployeeError && <p>{deleteEmployeeError}</p>}
      {editingUserId !== null && (
        <Dialog.Root
          open={editingUserId !== null}
          onOpenChange={(e) => {
            if (!e.open && !editEmployeeLoading) {
              setEditingUserId(null)
            }
          }}
        >
          <Portal>
            <Dialog.Backdrop />
            <Dialog.Positioner>
              <Dialog.Content>
                <Dialog.Header>
                  <Dialog.Title>Modifica dipendente</Dialog.Title>
                </Dialog.Header>

                <Dialog.Body>
                  <form onSubmit={onUpdateEmployee}>
                    <Stack gap={4}>
                      <Box>
                        <Text mb={1} fontSize="sm" fontWeight="medium">
                          Email
                        </Text>
                        <Input
                          id="edit-employee-email"
                          type="email"
                          required
                          value={editEmployeeEmail}
                          onChange={(event) => setEditEmployeeEmail(event.target.value)}
                        />
                      </Box>

                      <Box>
                        <Text mb={1} fontSize="sm" fontWeight="medium">
                          Nuova password
                        </Text>
                        <Input
                          id="edit-employee-password"
                          type="password"
                          value={editEmployeePassword}
                          onChange={(event) => setEditEmployeePassword(event.target.value)}
                          placeholder="Lascia vuoto per non modificarla"
                        />
                      </Box>

                      {editEmployeeError && (
                        <Text color="red.400">{editEmployeeError}</Text>
                      )}

                      {editEmployeeSuccess && (
                        <Text color="green.400">{editEmployeeSuccess}</Text>
                      )}

                      <Button
                        type="submit"
                        variant="primary"
                        disabled={editEmployeeLoading}
                      >
                        {editEmployeeLoading ? 'Salvataggio...' : 'Salva modifiche'}
                      </Button>
                    </Stack>
                  </form>
                </Dialog.Body>

                <Dialog.Footer>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setEditingUserId(null)}
                    disabled={editEmployeeLoading}
                  >
                    Annulla
                  </Button>
                </Dialog.Footer>
              </Dialog.Content>
            </Dialog.Positioner>
          </Portal>
        </Dialog.Root>
      )}
    </Stack>
  )
}