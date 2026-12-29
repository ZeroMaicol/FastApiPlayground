import { useState } from 'react'
import {
    createIndividualCustomer,
    type IndividualCustomerCreate,
    type IndividualCustomer
} from '../../services/customerService'
import axios from 'axios'
import {
    Button,
    Stack,
    Text,
    Box,
    Input,
    SimpleGrid,
    Field,
} from '@chakra-ui/react'

type IndividualCustomerFormProps = {
    onCustomerCreated: (customer: IndividualCustomer) => void
}

export default function IndividualCustomerForm({ onCustomerCreated }: IndividualCustomerFormProps) {
    const [firstName, setFirstName] = useState('')
    const [lastName, setLastName] = useState('')
    const [taxCode, setTaxCode] = useState('')
    const [email, setEmail] = useState('')
    const [phone, setPhone] = useState('')
    const [address, setAddress] = useState('')

    const [loading, setLoading] = useState(false)
    const [successMessage, setSuccessMessage] = useState('')
    const [errorMessage, setErrorMessage] = useState('')

    function resetForm() {
        setFirstName('')
        setLastName('')
        setTaxCode('')
        setEmail('')
        setPhone('')
        setAddress('')
    }

    async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
        e.preventDefault()
        setErrorMessage('')
        setSuccessMessage('')
        const customerData: IndividualCustomerCreate = {
            first_name: firstName,
            last_name: lastName,
            tax_code: taxCode,
            email,
            phone: phone || null,
            address: address || null,
        }
        setLoading(true)
        try {
            const createdCustomer = await createIndividualCustomer(customerData)
            onCustomerCreated(createdCustomer)
            setSuccessMessage('Cliente creato con successo!')
            resetForm()
        } catch (error) {
            if (axios.isAxiosError(error)) {
                if (error.response?.status === 409) {
                    setErrorMessage(error.response.data.detail)
                } else {
                    setErrorMessage('Errore durante la creazione del cliente.')
                }
            } else {
                setErrorMessage('Si è verificato un errore imprevisto.')
            }
        } finally {
            setLoading(false)
        }
    }
    return (
        <Stack gap={4} mt={4}>
            <Box>
                <Text fontSize="lg" fontWeight="semibold">
                    Nuova persona fisica
                </Text>
                <Text fontSize="sm" color="fg.muted">
                    Inserisci i dati anagrafici e i recapiti del cliente.
                </Text>
            </Box>

            <form onSubmit={handleSubmit}>
                <Stack gap={4}>
                    <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                        <Box>
                            <Field.Root>
                                <Field.Label htmlFor="firstName">Nome</Field.Label>
                                <Input
                                    id="firstName"
                                    value={firstName}
                                    onChange={(e) => setFirstName(e.target.value)}
                                    required
                                    autoComplete="given-name"
                                />
                            </Field.Root>
                        </Box>

                        <Box>
                            <Field.Root>
                                <Field.Label htmlFor="lastName">Cognome</Field.Label>
                                <Input
                                    id="lastName"
                                    value={lastName}
                                    onChange={(e) => setLastName(e.target.value)}
                                    required
                                    autoComplete="family-name"
                                />
                            </Field.Root>
                        </Box>

                        <Box>
                            <Field.Root>
                                <Field.Label htmlFor="taxCode">Codice Fiscale</Field.Label>
                                <Input
                                    id="taxCode"
                                    value={taxCode}
                                    maxLength={16}
                                    onChange={(e) => setTaxCode(e.target.value)}
                                    required
                                    autoComplete="off"
                                />
                            </Field.Root>
                        </Box>

                        <Box>
                            <Field.Root>
                                <Field.Label htmlFor="email">Email</Field.Label>
                                <Input
                                    id="email"
                                    type="email"
                                    value={email}
                                    autoComplete="email"
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </Field.Root>
                        </Box>

                        <Box>
                            <Field.Root>
                                <Field.Label htmlFor="phone">Telefono</Field.Label>
                                <Input
                                    id="phone"
                                    type="tel"
                                    value={phone}
                                    autoComplete="tel"
                                    onChange={(e) => setPhone(e.target.value)}
                                />
                            </Field.Root>
                        </Box>

                        <Box>
                            <Field.Root>
                                <Field.Label htmlFor="address">Indirizzo</Field.Label>
                                <Input
                                    id="address"
                                    autoComplete="street-address"
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                />
                            </Field.Root>
                        </Box>
                    </SimpleGrid>

                    {successMessage && (
                        <Text color="green.400" fontSize="sm">
                            {successMessage}
                        </Text>
                    )}

                    {errorMessage && (
                        <Text color="red.400" fontSize="sm">
                            {errorMessage}
                        </Text>
                    )}

                    <Button
                        type="submit"
                        variant="primary"
                        width="100%"
                        disabled={loading}
                    >
                        {loading ? 'Creazione in corso...' : 'Crea cliente'}
                    </Button>
                </Stack>
            </form>
        </Stack>
    )
}