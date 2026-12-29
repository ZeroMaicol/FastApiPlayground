import { Box, Heading, Text, Stack } from '@chakra-ui/react'
import { useCustomers } from '../../hooks/useCustomers'
import { useAuth } from '../../context/AuthContext'
import RecentCustomerNotes from './RecentCustomerNotes'
import { useCustomerNoteStatistics } from '../../hooks/useCustomerNoteStatistics'
import { useNavigate } from 'react-router-dom'

function EmployeeDashboard() {
    const { customers, customersLoaded, customersError } = useCustomers()
    const { user } = useAuth()
    const navigate = useNavigate()
    const assignedCustomers = customers.filter(
        customer => customer.assigned_user_id === user?.id
    )
    const individualCustomers = assignedCustomers.filter(
        customer => customer.customer_type === 'individual'
    ).length

    const businessCustomers = assignedCustomers.filter(
        customer => customer.customer_type === 'business'
    ).length

    const {
        statistics: noteStatistics,
        loading: notesLoading,
        error: notesError,
    } = useCustomerNoteStatistics()
    return (
        <Stack gap={6}>
            {!customersLoaded && !customersError && (
                <Text color="fg.muted">
                    Caricamento clienti...
                </Text>
            )}

            {customersError && (
                <Text color="red.400">
                    Impossibile caricare i clienti.
                </Text>
            )}
            {customersLoaded && !customersError && (
                <Stack direction={{ base: 'column', md: 'row' }} gap={4}>
                    <Box
                        flex="1"
                        p={4}
                        borderWidth="1px"
                        borderRadius="lg"
                        bg="#252525"
                        color="#f5f5f5"
                        borderColor="#444"
                        cursor="pointer"
                        onClick={() => navigate('/customers', {
                            state: { assignmentFilter: 'mine' }
                        })}
                    >
                        <Text color="fg.muted" fontSize="sm">
                            Clienti assegnati
                        </Text>
                        <Heading size="2xl">
                            {assignedCustomers.length}
                        </Heading>
                    </Box>

                    <Box
                        flex="1"
                        p={4}
                        borderWidth="1px"
                        borderRadius="lg"
                        bg="#252525"
                        color="#f5f5f5"
                        borderColor="#444"
                        cursor="pointer"
                        onClick={() => navigate('/customers', {
                            state: { typeFilter: 'individual', assignmentFilter: 'mine' }
                        })}
                    >
                        <Text color="fg.muted" fontSize="sm">
                            Persone fisiche
                        </Text>
                        <Heading size="2xl">
                            {individualCustomers}
                        </Heading>
                    </Box>

                    <Box
                        flex="1"
                        p={4}
                        borderWidth="1px"
                        borderRadius="lg"
                        bg="#252525"
                        color="#f5f5f5"
                        borderColor="#444"
                        cursor="pointer"
                        onClick={() => navigate('/customers', {
                            state: { typeFilter: 'business', assignmentFilter: 'mine' }
                        })}
                    >
                        <Text color="fg.muted" fontSize="sm">
                            Aziende
                        </Text>
                        <Heading size="2xl">
                            {businessCustomers}
                        </Heading>
                    </Box>
                </Stack>
            )}
            {!notesLoading && !notesError && noteStatistics && (
                <Stack direction={{ base: 'column', md: 'row' }} gap={4}>
                    <Box
                        flex="1"
                        p={4}
                        borderWidth="1px"
                        borderRadius="lg"
                        bg="#252525"
                        color="#f5f5f5"
                        borderColor="#444"
                    >
                        <Text color="fg.muted" fontSize="sm">
                            Note create oggi
                        </Text>
                        <Heading size="2xl">
                            {noteStatistics.notes_today}
                        </Heading>
                    </Box>

                    <Box
                        flex="1"
                        p={4}
                        borderWidth="1px"
                        borderRadius="lg"
                        bg="#252525"
                        color="#f5f5f5"
                        borderColor="#444"
                    >
                        <Text color="fg.muted" fontSize="sm">
                            Note create negli ultimi 7 giorni
                        </Text>
                        <Heading size="2xl">
                            {noteStatistics.notes_last_7_days}
                        </Heading>
                    </Box>
                </Stack>
            )}
            <RecentCustomerNotes />
        </Stack>
    )
}

export default EmployeeDashboard