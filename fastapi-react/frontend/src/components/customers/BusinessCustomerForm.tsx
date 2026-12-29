import { useState } from 'react'
import {
    createBusinessCustomer,
    type BusinessCustomerCreate,
    type BusinessCustomer
} from '../../services/customerService'
import axios from 'axios'
import {
    Button,
    Stack,
    Text,
    Box,
    Input,
    SimpleGrid,
    Field
} from '@chakra-ui/react'

type BusinessCustomerFormProps = {
    onCustomerCreated: (customer: BusinessCustomer) => void
}


export default function BusinessCustomerForm({ onCustomerCreated }: BusinessCustomerFormProps) {
    const [businessName, setBusinessName] = useState('')
    const [vatNumber, setVatNumber] = useState('')
    const [pec, setPec] = useState('')
    const [sdiCode, setSdiCode] = useState('')
    const [email, setEmail] = useState('')
    const [phone, setPhone] = useState('')
    const [address, setAddress] = useState('')

    const [successMessage, setSuccessMessage] = useState('')
    const [errorMessage, setErrorMessage] = useState('')
    const [loading, setLoading] = useState(false)

    function resetForm() {
        setBusinessName('')
        setVatNumber('')
        setPec('')
        setSdiCode('')
        setEmail('')
        setPhone('')
        setAddress('')
    }

    async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
        e.preventDefault()

        setErrorMessage('')
        setSuccessMessage('')
        setLoading(true)

        const customerData: BusinessCustomerCreate = {
            business_name: businessName,
            vat_number: vatNumber,
            pec: pec || null,
            sdi_code: sdiCode || null,
            email,
            phone: phone || null,
            address: address || null,
        }

        try {
            const createdCustomer = await createBusinessCustomer(customerData)

            onCustomerCreated(createdCustomer)
            setSuccessMessage('Azienda creata con successo!')
            resetForm()
        } catch (error) {
            if (axios.isAxiosError(error)) {
                if (error.response?.status === 409) {
                    setErrorMessage(error.response.data.detail)
                } else {
                    setErrorMessage('Errore durante la creazione dell’azienda.')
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
                    Nuova azienda
                </Text>
                <Text fontSize="sm" color="fg.muted">
                    Inserisci i dati fiscali e i recapiti dell'azienda.
                </Text>
            </Box>

            <form onSubmit={handleSubmit}>
                <Stack gap={4}>
                    <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                        <Box>
                            <Field.Root>
                                <Field.Label htmlFor="businessName">
                                    Ragione sociale
                                </Field.Label>
                                <Input
                                    id="businessName"
                                    value={businessName}
                                    autoComplete="organization"
                                    onChange={(e) => setBusinessName(e.target.value)}
                                    required
                                />
                            </Field.Root>
                        </Box>

                        <Box>
                            <Field.Root>
                                <Field.Label htmlFor="vatNumber">
                                    Partita IVA
                                </Field.Label>
                                <Input
                                    id="vatNumber"
                                    value={vatNumber}
                                    onChange={(e) => setVatNumber(e.target.value)}
                                    maxLength={11}
                                    autoComplete="off"
                                    required
                                />
                            </Field.Root>
                        </Box>

                        <Box>
                            <Field.Root>
                                <Field.Label htmlFor="pec">
                                    PEC
                                </Field.Label>
                                <Input
                                    id="pec"
                                    type="email"
                                    value={pec}
                                    onChange={(e) => setPec(e.target.value)}
                                    autoComplete="off"
                                />
                            </Field.Root>
                        </Box>

                        <Box>
                            <Field.Root>
                                <Field.Label htmlFor="sdiCode">
                                    Codice SDI
                                </Field.Label>
                                <Input
                                    id="sdiCode"
                                    value={sdiCode}
                                    onChange={(e) => setSdiCode(e.target.value)}
                                    maxLength={7}
                                    autoComplete="off"
                                />
                            </Field.Root>
                        </Box>

                        <Box>
                            <Field.Root>
                                <Field.Label htmlFor="businessEmail">
                                    Email
                                </Field.Label>
                                <Input
                                    id="businessEmail"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    autoComplete="email"
                                />
                            </Field.Root>
                        </Box>

                        <Box>
                            <Field.Root>
                                <Field.Label htmlFor="businessPhone">
                                    Telefono
                                </Field.Label>
                                <Input
                                    id="businessPhone"
                                    type="tel"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    autoComplete="tel"
                                />
                            </Field.Root>
                        </Box>

                        <Box>
                            <Field.Root>
                                <Field.Label htmlFor="businessAddress">
                                    Indirizzo
                                </Field.Label>
                                <Input
                                    id="businessAddress"
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    autoComplete="street-address"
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
                        variant="primary"
                        type="submit"
                        width="100%"
                        disabled={loading}
                    >
                        {loading ? 'Creazione in corso...' : 'Crea azienda'}
                    </Button>
                </Stack>
            </form >
        </Stack >
    )
}