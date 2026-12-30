import { useCustomers } from '../hooks/useCustomers'
import { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
    Dialog,
    Portal,
    Button,
    RadioGroup,
    Card,
    SimpleGrid,
    Stack,
    Text,
    Badge,
    Box,
    Heading,
    HStack,
    SegmentGroup,
    Input
} from '@chakra-ui/react'
import IndividualCustomerForm from '../components/customers/IndividualCustomerForm'
import BusinessCustomerForm from '../components/customers/BusinessCustomerForm'
import type { Customer } from '../services/customerService'
import CustomerDetails from '../components/customers/CustomerDetails'
import { useAuth } from '../context/AuthContext'

function Customers() {
    const { user } = useAuth()
    const location = useLocation()
    const [customerType, setCustomerType] = useState<'individual' | 'business'>('individual')
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
    const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
    const [assignmentFilter, setAssignmentFilter] = useState<
        'all' | 'assigned' | 'unassigned' | 'mine'
    >('all')

    const [typeFilter, setTypeFilter] = useState<
        'all' | 'individual' | 'business'
    >('all')
    const navigate = useNavigate()

    const {
        customers,
        setCustomers,
        customersError,
        customersLoaded,
        handleCustomerAssigned: assignCustomerInList,
    } = useCustomers()

    useEffect(() => {
        const navigationState = location.state as {
            customerId?: number
            assignmentFilter?: 'all' | 'assigned' | 'unassigned' | 'mine'
            typeFilter?: 'all' | 'individual' | 'business'
        } | null

        if (!navigationState) return

        if (navigationState.assignmentFilter) {
            setAssignmentFilter(navigationState.assignmentFilter)
        }

        if (navigationState.typeFilter) {
            setTypeFilter(navigationState.typeFilter)
        }

        if (navigationState.customerId) {
            if (!customersLoaded) return

            const customer = customers.find(
                customer => customer.id === navigationState.customerId
            )

            if (customer) {
                setSelectedCustomer(customer)
            }
        }

        navigate(location.pathname, {
            replace: true,
            state: null
        })
    }, [location.state, location.pathname, navigate, customers, customersLoaded])

    const [searchTerm, setSearchTerm] = useState('')

    const filteredCustomers = customers.filter((customer) => {
        const matchesAssignment =
            assignmentFilter === 'all' ||
            (assignmentFilter === 'assigned' && customer.assigned_user_id !== null) ||
            (assignmentFilter === 'unassigned' && customer.assigned_user_id === null) ||
            (assignmentFilter === 'mine' && customer.assigned_user_id === user?.id)

        const matchesType =
            typeFilter === 'all' ||
            customer.customer_type === typeFilter

        const search = searchTerm.toLowerCase().trim()

        const matchesSearch =
            customer.customer_type === 'individual'
                ? (
                    customer.first_name.toLowerCase().includes(search) ||
                    customer.last_name.toLowerCase().includes(search) ||
                    customer.email.toLowerCase().includes(search) ||
                    customer.tax_code.toLowerCase().includes(search)
                )
                : (
                    customer.business_name.toLowerCase().includes(search) ||
                    customer.email.toLowerCase().includes(search) ||
                    customer.vat_number.toLowerCase().includes(search)
                )

        return matchesAssignment && matchesType && matchesSearch
    })

    const filteredIndividualCustomers = filteredCustomers.filter(
        (customer) => customer.customer_type === 'individual'
    )

    const filteredBusinessCustomers = filteredCustomers.filter(
        (customer) => customer.customer_type === 'business'
    )

    function handleCustomerCreated(newCustomer: Customer) {
        setCustomers((prevCustomers) => [
            ...prevCustomers,
            newCustomer,
        ])
    }
    function handleCustomerUpdated(updatedCustomer: Customer) {
        setCustomers(prevCustomers =>
            prevCustomers.map(customer =>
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
        const updatedCustomer = await assignCustomerInList(customerId, userId)
        setSelectedCustomer(updatedCustomer)
        return updatedCustomer
    }

    return (
        <Stack gap={6} width="100%" minW="0">
            <Box mb={6}>
                <HStack justify="space-between" align="center">
                    <Box>
                        <Heading size="2xl">
                            Clienti
                        </Heading>
                        <Text color="gray.400" mt={1}>
                            Gestisci le persone fisiche e le aziende della tua organizzazione.
                        </Text>
                    </Box>

                    <Button variant="primary" onClick={() => setIsCreateModalOpen(true)}>
                        Nuovo cliente
                    </Button>
                </HStack>
            </Box>
            {!customersLoaded && <p>Caricamento clienti...</p>}
            {customersError && (
                <p>Impossibile caricare i clienti.</p>
            )}
            <Box width="100%" minW="0" overflowX="auto">
                <SegmentGroup.Root
                    value={assignmentFilter}
                    onValueChange={(details) =>
                        setAssignmentFilter(details.value as typeof assignmentFilter)
                    }
                    size="sm"
                    width="fit-content"
                    minW="max-content"
                >
                    <SegmentGroup.Items
                        items={[
                            { label: 'Tutti', value: 'all' },
                            { label: 'Assegnati', value: 'assigned' },
                            { label: 'Assegnati a me', value: 'mine' },
                            ...(user?.role === 'admin'
                                ? [{ label: 'Non assegnati', value: 'unassigned' }]
                                : []),
                        ]}
                    />
                </SegmentGroup.Root>
            </Box>
            <Box width="100%" minW="0" overflowX="auto">
                <SegmentGroup.Root
                    value={typeFilter}
                    onValueChange={(details) =>
                        setTypeFilter(details.value as typeof typeFilter)
                    }
                    size="sm"
                    width="fit-content"
                    minW="max-content"
                >
                    <SegmentGroup.Items
                        items={[
                            { label: 'Tutti', value: 'all' },
                            { label: 'Persone fisiche', value: 'individual' },
                            { label: 'Aziende', value: 'business' },
                        ]}
                    />
                </SegmentGroup.Root>
            </Box>
            <Box mb={4}>
                <HStack
                    width="100%"
                    maxW={{ base: '100%', md: '450px' }}
                    minW="0"
                    align="center"
                >
                    <Input
                        placeholder="Cerca cliente..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        flex="1"
                        minW="0"
                    />

                    {searchTerm && (
                        <Button
                            variant="secondary"
                            onClick={() => setSearchTerm('')}
                        >
                            Cancella
                        </Button>
                    )}
                </HStack>
            </Box>
            <Dialog.Root
                open={isCreateModalOpen}
                onOpenChange={(e) => {
                    if (!e.open) setIsCreateModalOpen(false)
                }}
            >
                <Portal>
                    <Dialog.Backdrop />
                    <Dialog.Positioner>
                        <Dialog.Content>
                            <Dialog.Header>
                                <Dialog.Title>Nuovo cliente</Dialog.Title>
                            </Dialog.Header>

                            <Dialog.Body>
                                <RadioGroup.Root
                                    value={customerType}
                                    onValueChange={(e) => setCustomerType(e.value as 'individual' | 'business')}
                                >
                                    <RadioGroup.Item value="individual">
                                        <RadioGroup.ItemHiddenInput />
                                        <RadioGroup.ItemIndicator />
                                        <RadioGroup.ItemText>Persona fisica</RadioGroup.ItemText>
                                    </RadioGroup.Item>

                                    <RadioGroup.Item value="business">
                                        <RadioGroup.ItemHiddenInput />
                                        <RadioGroup.ItemIndicator />
                                        <RadioGroup.ItemText>Azienda</RadioGroup.ItemText>
                                    </RadioGroup.Item>
                                </RadioGroup.Root>

                                {customerType === 'individual' && (
                                    <IndividualCustomerForm
                                        onCustomerCreated={handleCustomerCreated}
                                    />
                                )}

                                {customerType === 'business' && (
                                    <BusinessCustomerForm
                                        onCustomerCreated={handleCustomerCreated}
                                    />
                                )}
                            </Dialog.Body>

                            <Dialog.Footer>
                                <Button
                                    variant="secondary"
                                    onClick={() => setIsCreateModalOpen(false)}
                                >
                                    Annulla
                                </Button>
                            </Dialog.Footer>
                        </Dialog.Content>
                    </Dialog.Positioner>
                </Portal>
            </Dialog.Root>
            <Box mb={8}>
                <Heading size="lg" mb={4}>
                    Persone fisiche
                    <Badge ml={3} colorPalette="blue" variant="subtle">
                        {filteredIndividualCustomers.length}
                    </Badge>
                </Heading>
                {filteredIndividualCustomers.length === 0 ? (
                    <Text color="fg.muted">
                        {searchTerm
                            ? 'Nessuna persona fisica trovata.'
                            : 'Nessuna persona fisica registrata.'}
                    </Text>
                ) : (
                    <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap={4}>
                        {filteredIndividualCustomers.map((customer) => (
                            <Card.Root
                                key={customer.id}
                                cursor="pointer"
                                variant="outline"
                                borderRadius="lg"
                                bg="#252525"
                                color="#f5f5f5"
                                borderColor="#444"
                                onClick={() => setSelectedCustomer(customer)}
                                _hover={{
                                    borderColor: 'blue.400',
                                    shadow: 'sm',
                                    transform: 'translateY(-2px)',
                                }}
                                transition="all 0.2s"
                            >
                                <Card.Body padding={3}>
                                    <Stack gap={2}>
                                        <Text fontWeight="bold" fontSize="md">
                                            {customer.first_name} {customer.last_name}
                                        </Text>

                                        <Text fontSize="sm" color="gray.400">
                                            {customer.email}
                                        </Text>

                                        {user?.role === 'admin' ? (
                                            <Badge
                                                colorPalette={customer.assigned_user ? 'green' : 'gray'}
                                                variant="subtle"
                                                width="fit-content"
                                            >
                                                {customer.assigned_user?.email ?? 'Non assegnato'}
                                            </Badge>
                                        ) : (
                                            <Badge
                                                colorPalette={customer.assigned_user_id === user?.id ? 'green' : 'gray'}
                                                variant="subtle"
                                                width="fit-content"
                                            >
                                                {customer.assigned_user_id === user?.id
                                                    ? 'Assegnato a me'
                                                    : 'Non assegnato a me'}
                                            </Badge>
                                        )}
                                    </Stack>
                                </Card.Body>
                            </Card.Root>
                        ))}
                    </SimpleGrid>
                )}
            </Box>

            <Box mb={8}>
                <Heading size="lg" mb={4}>
                    Aziende
                    <Badge ml={3} colorPalette="purple" variant="subtle">
                        {filteredBusinessCustomers.length}
                    </Badge>
                </Heading>
                {filteredBusinessCustomers.length === 0 ? (
                    <Text color="fg.muted">
                        {searchTerm
                            ? 'Nessuna azienda trovata.'
                            : 'Nessuna azienda registrata.'}
                    </Text>
                ) : (
                    <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap={4}>
                        {filteredBusinessCustomers.map((customer) => (
                            <Card.Root
                                key={customer.id}
                                cursor="pointer"
                                variant="outline"
                                bg="#252525"
                                color="#f5f5f5"
                                borderColor="#444"
                                borderRadius="lg"
                                onClick={() => setSelectedCustomer(customer)}
                                _hover={{
                                    borderColor: 'blue.400',
                                    shadow: 'sm',
                                    transform: 'translateY(-2px)',
                                }}
                                transition="all 0.2s"
                            >
                                <Card.Body padding={3}>
                                    <Stack gap={2}>
                                        <Text fontWeight="bold" fontSize="md">
                                            {customer.business_name}
                                        </Text>

                                        <Text fontSize="sm" color="gray.400">
                                            P. IVA: {customer.vat_number}
                                        </Text>

                                        <Text fontSize="sm" color="gray.400">
                                            {customer.email}
                                        </Text>

                                        {user?.role === 'admin' ? (
                                            <Badge
                                                colorPalette={customer.assigned_user ? 'green' : 'gray'}
                                                variant="subtle"
                                                width="fit-content"
                                            >
                                                {customer.assigned_user?.email ?? 'Non assegnato'}
                                            </Badge>
                                        ) : (
                                            <Badge
                                                colorPalette={customer.assigned_user_id === user?.id ? 'green' : 'gray'}
                                                variant="subtle"
                                                width="fit-content"
                                            >
                                                {customer.assigned_user_id === user?.id
                                                    ? 'Assegnato a me'
                                                    : 'Non assegnato a me'}
                                            </Badge>
                                        )}
                                    </Stack>
                                </Card.Body>
                            </Card.Root>
                        ))}
                    </SimpleGrid>
                )}
            </Box>
            <Dialog.Root
                open={selectedCustomer !== null}
                motionPreset="none"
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
        </Stack>
    )
}

export default Customers