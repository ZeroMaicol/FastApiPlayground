import { useCustomers } from '../hooks/useCustomers'
import { useState } from 'react'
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
    const [customerType, setCustomerType] = useState<'individual' | 'business'>('individual')
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
    const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
    const [customerFilter, setCustomerFilter] = useState<'all' | 'mine' | 'unassigned'>('all')
    const {
        customers,
        setCustomers,
        customersError,
        customersLoaded,
        handleCustomerAssigned: assignCustomerInList,
    } = useCustomers()
    const [searchTerm, setSearchTerm] = useState('')

    const filteredCustomers = customers.filter((customer) => {
        const matchesFilter =
            customerFilter === 'all' ||
            (customerFilter === 'mine' && customer.assigned_user_id === user?.id) ||
            (customerFilter === 'unassigned' && customer.assigned_user_id === null)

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

        return matchesFilter && matchesSearch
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
    async function handleCustomerAssigned(
        customerId: number,
        userId: number | null
    ) {
        const updatedCustomer = await assignCustomerInList(customerId, userId)
        setSelectedCustomer(updatedCustomer)
        return updatedCustomer
    }

    return (
        <Stack gap={6}>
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
            <SegmentGroup.Root
                value={customerFilter}
                onValueChange={(details) =>
                    setCustomerFilter(details.value as 'all' | 'mine' | 'unassigned')
                }
            >
                <SegmentGroup.Items
                    items={[
                        { label: 'Tutti', value: 'all' },
                        { label: 'Assegnati a me', value: 'mine' },
                        ...(user?.role === 'admin'
                            ? [{ label: 'Non assegnati', value: 'unassigned' }]
                            : []),
                    ]}
                />
            </SegmentGroup.Root>
            <Box mb={4}>
                <HStack maxW="450px">
                    <Input
                        placeholder="Cerca cliente..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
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