import { Box, Heading, Text, Stack } from '@chakra-ui/react'
import { useCustomers } from '../../hooks/useCustomers'
import { useAuth } from '../../context/AuthContext'
function EmployeeDashboard() {
    const { customers, customersLoaded, customersError } = useCustomers()
    const { user } = useAuth()
    const assignedCustomers = customers.filter(
        customer => customer.assigned_user_id === user?.id
    )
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
                <Box
                    p={4}
                    borderWidth="1px"
                    borderRadius="lg"
                    bg="#252525"
                    color="#f5f5f5"
                    borderColor="#444"
                >
                    <Text color="fg.muted" fontSize="sm">
                        Clienti assegnati
                    </Text>

                    <Heading size="2xl">
                        {assignedCustomers.length}
                    </Heading>
                </Box>
            )}
        </Stack>
    )
}

export default EmployeeDashboard