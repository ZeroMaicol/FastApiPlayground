import type { Customer } from '../../services/customerService'
import { Box, Heading, Text, Separator, Stack, Button, Input, HStack, SimpleGrid, Dialog, Portal } from '@chakra-ui/react'
import { useState } from 'react'
import {
    updateIndividualCustomer,
    updateBusinessCustomer,
    deleteCustomer
} from '../../services/customerService'
import CustomerNotesDialog from './CustomerNotesDialog'
import type {
    IndividualCustomerUpdate,
    BusinessCustomerUpdate,
} from '../../services/customerService'
import CustomerAssignment from './CustomerAssignment'
import axios from 'axios'
import { useAuth } from '../../context/AuthContext'

type CustomerDetailsProps = {
    customer: Customer
    onCustomerUpdated: (customer: Customer) => void
    onCustomerAssigned: (
        customerId: number,
        userId: number | null
    ) => Promise<Customer>
    onCustomerDeleted: (customerId: number) => void
}

export default function CustomerDetails({
    customer,
    onCustomerUpdated,
    onCustomerAssigned,
    onCustomerDeleted,
}: CustomerDetailsProps) {
    const { user } = useAuth()
    const canEdit = user?.role === 'admin' || (user?.role === 'employee' && customer.assigned_user_id === user.id)
    const [isEditing, setIsEditing] = useState(false)
    const [email, setEmail] = useState(customer.email)
    const [phone, setPhone] = useState(customer.phone ?? '')
    const [address, setAddress] = useState(customer.address ?? '')
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
    const [firstName, setFirstName] = useState(
        customer.customer_type === 'individual' ? customer.first_name : ''
    )
    const [lastName, setLastName] = useState(
        customer.customer_type === 'individual' ? customer.last_name : ''
    )
    const [taxCode, setTaxCode] = useState(
        customer.customer_type === 'individual' ? customer.tax_code : ''
    )

    const [businessName, setBusinessName] = useState(
        customer.customer_type === 'business' ? customer.business_name : ''
    )
    const [vatNumber, setVatNumber] = useState(
        customer.customer_type === 'business' ? customer.vat_number : ''
    )
    const [pec, setPec] = useState(
        customer.customer_type === 'business' ? customer.pec ?? '' : ''
    )
    const [sdiCode, setSdiCode] = useState(
        customer.customer_type === 'business' ? customer.sdi_code ?? '' : ''
    )
    const [errorMessage, setErrorMessage] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [isNotesOpen, setIsNotesOpen] = useState(false)
    async function handleUpdateCustomer() {
        setErrorMessage('')
        setIsLoading(true)

        try {
            let updatedCustomer: Customer

            if (customer.customer_type === 'individual') {
                const data: IndividualCustomerUpdate = {
                    customer_type: 'individual',
                    first_name: firstName,
                    last_name: lastName,
                    tax_code: taxCode,
                    email,
                    phone: phone || null,
                    address: address || null,
                }

                updatedCustomer = await updateIndividualCustomer(customer.id, data)
            } else {
                const data: BusinessCustomerUpdate = {
                    customer_type: 'business',
                    business_name: businessName,
                    vat_number: vatNumber,
                    pec: pec || null,
                    sdi_code: sdiCode || null,
                    email,
                    phone: phone || null,
                    address: address || null,
                }

                updatedCustomer = await updateBusinessCustomer(customer.id, data)
            }

            onCustomerUpdated(updatedCustomer)
            setIsEditing(false)
        } catch (error) {
            if (axios.isAxiosError(error)) {
                const detail = error.response?.data?.detail

                if (typeof detail === 'string') {
                    setErrorMessage(detail)
                } else if (Array.isArray(detail)) {
                    setErrorMessage(
                        detail.map(item => item.msg).join(', ')
                    )
                } else {
                    setErrorMessage('Errore durante la modifica del cliente.')
                }
            } else {
                setErrorMessage('Si è verificato un errore imprevisto.')
            }
        } finally {
            setIsLoading(false)
        }
    }
    async function handleDeleteCustomer() {
        setErrorMessage('')
        setIsLoading(true)

        try {
            await deleteCustomer(customer.id)
            onCustomerDeleted(customer.id)
        } catch (error) {
            if (axios.isAxiosError(error)) {
                const detail = error.response?.data?.detail
                setErrorMessage(
                    typeof detail === 'string'
                        ? detail
                        : 'Errore durante l’eliminazione del cliente.'
                )
            } else {
                setErrorMessage('Si è verificato un errore imprevisto.')
            }
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <Stack gap={5}>
            {!isEditing ? (
                <>
                    {user?.role === 'admin' && (
                        <CustomerAssignment
                            customer={customer}
                            onCustomerAssigned={onCustomerAssigned}
                        />
                    )}
                    <Box>
                        <Heading size="md" mb={3}>
                            Dati generali
                        </Heading>

                        <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                            <Box>
                                <Text fontSize="xs" color="fg.muted">Email</Text>
                                <Text fontWeight="medium">{customer.email}</Text>
                            </Box>

                            <Box>
                                <Text fontSize="xs" color="fg.muted">Telefono</Text>
                                <Text fontWeight="medium">
                                    {customer.phone ?? 'Non specificato'}
                                </Text>
                            </Box>

                            <Box>
                                <Text fontSize="xs" color="fg.muted">Indirizzo</Text>
                                <Text fontWeight="medium">
                                    {customer.address ?? 'Non specificato'}
                                </Text>
                            </Box>

                            <Box>
                                <Text fontSize="xs" color="fg.muted">Assegnato a</Text>
                                <Text fontWeight="medium">
                                    {customer.assigned_user?.email ?? 'Non assegnato'}
                                </Text>
                            </Box>
                        </SimpleGrid>
                    </Box>

                    <Separator />
                    <Box>
                        <Heading size="md" mb={3}>
                            {customer.customer_type === 'individual'
                                ? 'Dati persona fisica'
                                : 'Dati azienda'}
                        </Heading>

                        <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                            {customer.customer_type === 'individual' ? (
                                <>
                                    <Box>
                                        <Text fontSize="xs" color="fg.muted">Nome</Text>
                                        <Text fontWeight="medium">{customer.first_name}</Text>
                                    </Box>

                                    <Box>
                                        <Text fontSize="xs" color="fg.muted">Cognome</Text>
                                        <Text fontWeight="medium">{customer.last_name}</Text>
                                    </Box>

                                    <Box>
                                        <Text fontSize="xs" color="fg.muted">Codice fiscale</Text>
                                        <Text fontWeight="medium">{customer.tax_code}</Text>
                                    </Box>
                                </>
                            ) : (
                                <>
                                    <Box>
                                        <Text fontSize="xs" color="fg.muted">Ragione sociale</Text>
                                        <Text fontWeight="medium">{customer.business_name}</Text>
                                    </Box>

                                    <Box>
                                        <Text fontSize="xs" color="fg.muted">Partita IVA</Text>
                                        <Text fontWeight="medium">{customer.vat_number}</Text>
                                    </Box>

                                    <Box>
                                        <Text fontSize="xs" color="fg.muted">PEC</Text>
                                        <Text fontWeight="medium">{customer.pec ?? 'Non specificata'}</Text>
                                    </Box>

                                    <Box>
                                        <Text fontSize="xs" color="fg.muted">Codice SDI</Text>
                                        <Text fontWeight="medium">{customer.sdi_code ?? 'Non specificato'}</Text>
                                    </Box>
                                </>
                            )}
                        </SimpleGrid>
                    </Box>
                    <Separator />
                    {canEdit && (
                        <Button
                            variant="secondary"
                            onClick={() => {
                                setIsEditing(true)
                                setErrorMessage('')
                            }}
                        >
                            Modifica
                        </Button>
                    )}
                    {user?.role === 'admin' && (
                        <Button
                            variant="danger"
                            onClick={() => setIsDeleteDialogOpen(true)}
                        >
                            Elimina cliente
                        </Button>
                    )}
                    <Button
                        variant="secondary"
                        onClick={() => setIsNotesOpen(true)}
                    >
                        Note e attività
                    </Button>
                    <CustomerNotesDialog
                        customerId={customer.id}
                        userId={user!.id}
                        userRole={user!.role}
                        assignedUserId={customer.assigned_user_id}
                        open={isNotesOpen}
                        onClose={() => setIsNotesOpen(false)}
                    />
                </>
            ) : (
                <Stack gap={4}>
                    <Box>
                        <Heading size="md">Modifica cliente</Heading>
                        <Text fontSize="sm" color="fg.muted">
                            Aggiorna i dati anagrafici e i recapiti del cliente.
                        </Text>
                    </Box>

                    <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                        <Box>
                            <Text mb={1} fontSize="sm" fontWeight="medium">Email</Text>
                            <Input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </Box>

                        <Box>
                            <Text mb={1} fontSize="sm" fontWeight="medium">Telefono</Text>
                            <Input
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                            />
                        </Box>

                        <Box>
                            <Text mb={1} fontSize="sm" fontWeight="medium">Indirizzo</Text>
                            <Input
                                value={address}
                                onChange={(e) => setAddress(e.target.value)}
                            />
                        </Box>

                        {customer.customer_type === 'individual' ? (
                            <>
                                <Box>
                                    <Text mb={1} fontSize="sm" fontWeight="medium">Nome</Text>
                                    <Input
                                        value={firstName}
                                        onChange={(e) => setFirstName(e.target.value)}
                                    />
                                </Box>

                                <Box>
                                    <Text mb={1} fontSize="sm" fontWeight="medium">Cognome</Text>
                                    <Input
                                        value={lastName}
                                        onChange={(e) => setLastName(e.target.value)}
                                    />
                                </Box>

                                <Box>
                                    <Text mb={1} fontSize="sm" fontWeight="medium">Codice fiscale</Text>
                                    <Input
                                        value={taxCode}
                                        onChange={(e) => setTaxCode(e.target.value)}
                                        maxLength={16}
                                    />
                                </Box>
                            </>
                        ) : (
                            <>
                                <Box>
                                    <Text mb={1} fontSize="sm" fontWeight="medium">Ragione sociale</Text>
                                    <Input
                                        value={businessName}
                                        onChange={(e) => setBusinessName(e.target.value)}
                                    />
                                </Box>

                                <Box>
                                    <Text mb={1} fontSize="sm" fontWeight="medium">Partita IVA</Text>
                                    <Input
                                        value={vatNumber}
                                        onChange={(e) => setVatNumber(e.target.value)}
                                        maxLength={11}
                                    />
                                </Box>

                                <Box>
                                    <Text mb={1} fontSize="sm" fontWeight="medium">PEC</Text>
                                    <Input
                                        type="email"
                                        value={pec}
                                        onChange={(e) => setPec(e.target.value)}
                                    />
                                </Box>

                                <Box>
                                    <Text mb={1} fontSize="sm" fontWeight="medium">Codice SDI</Text>
                                    <Input
                                        value={sdiCode}
                                        onChange={(e) => setSdiCode(e.target.value)}
                                        maxLength={7}
                                    />
                                </Box>
                            </>
                        )}
                    </SimpleGrid>

                    {errorMessage && (
                        <Text color="red.400" fontSize="sm" fontWeight="medium">
                            {errorMessage}
                        </Text>
                    )}

                    <HStack gap={3} justify="flex-end">
                        <Button
                            variant="secondary"
                            onClick={() => {
                                setIsEditing(false)
                                setErrorMessage('')
                            }}
                        >
                            Annulla
                        </Button>

                        <Button
                            variant="primary"
                            onClick={handleUpdateCustomer}
                            loading={isLoading}
                        >
                            Salva modifiche
                        </Button>
                    </HStack>
                </Stack>
            )}
            <Dialog.Root
                open={isDeleteDialogOpen}
                onOpenChange={(e) => {
                    if (!e.open) setIsDeleteDialogOpen(false)
                }}
            >
                <Portal>
                    <Dialog.Backdrop />
                    <Dialog.Positioner>
                        <Dialog.Content>
                            <Dialog.Header>
                                <Dialog.Title>Elimina cliente</Dialog.Title>
                            </Dialog.Header>

                            <Dialog.Body>
                                <Text>
                                    Sei sicuro di voler eliminare questo cliente?
                                    L'operazione non può essere annullata.
                                </Text>

                                {errorMessage && (
                                    <Text color="red.400" mt={3}>
                                        {errorMessage}
                                    </Text>
                                )}
                            </Dialog.Body>

                            <Dialog.Footer>
                                <Button
                                    variant="secondary"
                                    onClick={() => setIsDeleteDialogOpen(false)}
                                    disabled={isLoading}
                                >
                                    Annulla
                                </Button>

                                <Button
                                    colorPalette="red"
                                    onClick={handleDeleteCustomer}
                                    loading={isLoading}
                                >
                                    Conferma eliminazione
                                </Button>
                            </Dialog.Footer>
                        </Dialog.Content>
                    </Dialog.Positioner>
                </Portal>
            </Dialog.Root>
        </Stack>
    )
}