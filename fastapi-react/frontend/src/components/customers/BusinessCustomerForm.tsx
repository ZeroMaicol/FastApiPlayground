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
                            <Text mb={1} fontSize="sm" fontWeight="medium">
                                Ragione sociale
                            </Text>
                            <Input
                                id="businessName"
                                value={businessName}
                                onChange={(e) => setBusinessName(e.target.value)}
                                required
                            />
                        </Box>

                        <Box>
                            <Text mb={1} fontSize="sm" fontWeight="medium">
                                Partita IVA
                            </Text>
                            <Input
                                id="vatNumber"
                                value={vatNumber}
                                onChange={(e) => setVatNumber(e.target.value)}
                                maxLength={11}
                                required
                            />
                        </Box>

                        <Box>
                            <Text mb={1} fontSize="sm" fontWeight="medium">
                                PEC
                            </Text>
                            <Input
                                id="pec"
                                type="email"
                                value={pec}
                                onChange={(e) => setPec(e.target.value)}
                            />
                        </Box>

                        <Box>
                            <Text mb={1} fontSize="sm" fontWeight="medium">
                                Codice SDI
                            </Text>
                            <Input
                                id="sdiCode"
                                value={sdiCode}
                                onChange={(e) => setSdiCode(e.target.value)}
                                maxLength={7}
                            />
                        </Box>

                        <Box>
                            <Text mb={1} fontSize="sm" fontWeight="medium">
                                Email
                            </Text>
                            <Input
                                id="businessEmail"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </Box>

                        <Box>
                            <Text mb={1} fontSize="sm" fontWeight="medium">
                                Telefono
                            </Text>
                            <Input
                                id="businessPhone"
                                type="tel"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                            />
                        </Box>

                        <Box>
                            <Text mb={1} fontSize="sm" fontWeight="medium">
                                Indirizzo
                            </Text>
                            <Input
                                id="businessAddress"
                                value={address}
                                onChange={(e) => setAddress(e.target.value)}
                            />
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