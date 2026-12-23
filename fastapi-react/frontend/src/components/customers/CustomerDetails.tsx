import type { Customer } from '../../services/customerService'
import { Box, Heading, Text, Separator, Stack, Button, Input, HStack } from '@chakra-ui/react'
import { useState } from 'react'
import {
    updateIndividualCustomer,
    updateBusinessCustomer,
} from '../../services/customerService'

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
}

export default function CustomerDetails({
    customer,
    onCustomerUpdated,
    onCustomerAssigned
}: CustomerDetailsProps) {
    const { user } = useAuth()
    const canEdit = user?.role === 'admin' || (user?.role === 'employee' && customer.assigned_user_id === user.id)
    const [isEditing, setIsEditing] = useState(false)
    const [email, setEmail] = useState(customer.email)
    const [phone, setPhone] = useState(customer.phone ?? '')
    const [address, setAddress] = useState(customer.address ?? '')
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

                        <Stack gap={2}>
                            <Text>Email: {customer.email}</Text>
                            <Text>Telefono: {customer.phone ?? 'Non specificato'}</Text>
                            <Text>Indirizzo: {customer.address ?? 'Non specificato'}</Text>
                            <Text>
                                Assegnato a: {customer.assigned_user?.email ?? 'Non assegnato'}
                            </Text>
                        </Stack>
                    </Box>

                    <Separator />

                    <Box>
                        {customer.customer_type === 'individual' ? (
                            <>
                                <Heading size="md" mb={3}>
                                    Dati persona fisica
                                </Heading>

                                <Stack gap={2}>
                                    <Text>Nome: {customer.first_name}</Text>
                                    <Text>Cognome: {customer.last_name}</Text>
                                    <Text>Codice fiscale: {customer.tax_code}</Text>
                                </Stack>
                            </>
                        ) : (
                            <>
                                <Heading size="md" mb={3}>
                                    Dati azienda
                                </Heading>

                                <Stack gap={2}>
                                    <Text>Ragione sociale: {customer.business_name}</Text>
                                    <Text>Partita IVA: {customer.vat_number}</Text>
                                    <Text>PEC: {customer.pec ?? 'Non specificata'}</Text>
                                    <Text>Codice SDI: {customer.sdi_code ?? 'Non specificato'}</Text>
                                </Stack>
                            </>
                        )}
                    </Box>
                    {canEdit && (
                        <Button
                            colorPalette="blue"
                            variant="outline"
                            onClick={() => {
                                setIsEditing(true)
                                setErrorMessage('')
                            }}
                        >
                            Modifica
                        </Button>
                    )}
                </>
            ) : (
                <Stack gap={3}>
                    <Heading size="md">Modifica cliente</Heading>

                    <Input
                        placeholder="Email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />

                    <Input
                        placeholder="Telefono"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                    />

                    <Input
                        placeholder="Indirizzo"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                    />

                    {customer.customer_type === 'individual' ? (
                        <>
                            <Input
                                placeholder="Nome"
                                value={firstName}
                                onChange={(e) => setFirstName(e.target.value)}
                            />
                            <Input
                                placeholder="Cognome"
                                value={lastName}
                                onChange={(e) => setLastName(e.target.value)}
                            />
                            <Input
                                placeholder="Codice fiscale"
                                value={taxCode}
                                onChange={(e) => setTaxCode(e.target.value)}
                            />
                        </>
                    ) : (
                        <>
                            <Input
                                placeholder="Ragione sociale"
                                value={businessName}
                                onChange={(e) => setBusinessName(e.target.value)}
                            />
                            <Input
                                placeholder="Partita IVA"
                                value={vatNumber}
                                onChange={(e) => setVatNumber(e.target.value)}
                            />
                            <Input
                                placeholder="PEC"
                                type="email"
                                value={pec}
                                onChange={(e) => setPec(e.target.value)}
                            />
                            <Input
                                placeholder="Codice SDI"
                                value={sdiCode}
                                onChange={(e) => setSdiCode(e.target.value)}
                            />
                        </>
                    )}
                    {errorMessage && (
                        <Text color="red.500" fontWeight="medium">
                            {errorMessage}
                        </Text>
                    )}
                    <HStack gap={3}>
                        <Button
                            colorPalette="blue"
                            onClick={handleUpdateCustomer}
                            loading={isLoading}
                        >
                            Salva modifiche
                        </Button>

                        <Button
                            variant="outline"
                            onClick={() => {
                                setIsEditing(false)
                                setErrorMessage('')
                            }}
                        >
                            Annulla
                        </Button>
                    </HStack>
                </Stack>
            )}
        </Stack>
    )
}