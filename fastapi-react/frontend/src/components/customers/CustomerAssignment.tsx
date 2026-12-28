import { useEffect, useState } from 'react'
import { Button, NativeSelect, Stack, Text, Box } from '@chakra-ui/react'
import { getUsers } from '../../services/userService'
import type { User } from '../../services/userService'
import type { Customer } from '../../services/customerService'
import { useAuth } from '../../context/AuthContext'

type CustomerAssignmentProps = {
    customer: Customer
    onCustomerAssigned: (
        customerId: number,
        userId: number | null
    ) => Promise<Customer>
}

export default function CustomerAssignment({
    customer,
    onCustomerAssigned,
}: CustomerAssignmentProps) {
    const { user: currentUser } = useAuth()
    const [users, setUsers] = useState<User[]>([])
    const [selectedUserId, setSelectedUserId] = useState(
        customer.assigned_user_id?.toString() ?? ''
    )
    const [usersLoading, setUsersLoading] = useState(false)
    const [isSaving, setIsSaving] = useState(false)
    const [errorMessage, setErrorMessage] = useState('')

    async function handleAssignment() {
        setErrorMessage('')
        setIsSaving(true)

        try {
            await onCustomerAssigned(
                customer.id,
                selectedUserId === '' ? null : Number(selectedUserId)
            )
        } catch (error) {
            console.error('Errore durante l’assegnazione:', error)
            setErrorMessage('Impossibile aggiornare l’assegnazione.')
        } finally {
            setIsSaving(false)
        }
    }

    useEffect(() => {
        async function loadUsers() {
            setUsersLoading(true)
            try {
                const data = await getUsers()
                setUsers(data)
            } catch (error) {
                console.error('Errore nel recupero degli utenti:', error)
                setErrorMessage('Impossibile caricare gli utenti.')
            } finally {
                setUsersLoading(false)
            }
        }
        loadUsers()
    }, [])

    useEffect(() => {
        setSelectedUserId(customer.assigned_user_id?.toString() ?? '')
    }, [customer.id, customer.assigned_user_id])

    return (
        <Stack gap={3}>
            <Box>
                <Text fontSize="md" fontWeight="semibold">
                    Assegnazione cliente
                </Text>
                <Text fontSize="sm" color="fg.muted">
                    Seleziona il dipendente responsabile di questo cliente.
                </Text>
            </Box>

            {usersLoading ? (
                <Text>Caricamento utenti...</Text>
            ) : (
                <NativeSelect.Root colorPalette="blue" width="100%">
                    <NativeSelect.Field
                        value={selectedUserId}
                        onChange={(e) => setSelectedUserId(e.target.value)}
                        bg="bg"
                        color="fg"
                    >
                        <option value="">Nessuna assegnazione</option>

                        {users
                            .filter(user =>
                                user.role === 'employee' || user.id === currentUser?.id
                            )
                            .map(user => (
                                <option key={user.id} value={user.id}>
                                    {user.email} ({user.role})
                                </option>
                            ))}
                    </NativeSelect.Field>
                    <NativeSelect.Indicator />
                </NativeSelect.Root>
            )}

            {errorMessage && (
                <Text color="red.400" fontSize="sm" fontWeight="medium">
                    {errorMessage}
                </Text>
            )}

            <Button
                variant="primary"
                loading={isSaving}
                disabled={usersLoading || isSaving}
                onClick={handleAssignment}
                alignSelf="flex-end"
            >
                Salva assegnazione
            </Button>
        </Stack>
    )
}