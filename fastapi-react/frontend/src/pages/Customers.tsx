import { useCustomers } from '../hooks/useCustomers'
import { useState } from 'react'
import {
    Dialog,
    Portal,
    Button,
    RadioGroup
} from '@chakra-ui/react'
import IndividualCustomerForm from '../components/customers/IndividualCustomerForm'
import BusinessCustomerForm from '../components/customers/BusinessCustomerForm'
import type { Customer } from '../services/customerService'

function Customers() {
    const [customerType, setCustomerType] = useState<'individual' | 'business'>('individual')
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
    const {
        customers,
        setCustomers,
        customersError,
        customersLoaded,
    } = useCustomers()
    const individualCustomers = customers.filter(
        (customer) => customer.customer_type === 'individual'
    )

    const businessCustomers = customers.filter(
        (customer) => customer.customer_type === 'business'
    )

    function handleCustomerCreated(newCustomer: Customer) {
        setCustomers((prevCustomers) => [
            ...prevCustomers,
            newCustomer,
        ])
    }

    return (
        <div>
            <h1>Clienti</h1>
            {!customersLoaded && <p>Caricamento clienti...</p>}
            {customersError && (
                <p>Impossibile caricare i clienti.</p>
            )}
            <Dialog.Root
                open={isCreateModalOpen}
                onOpenChange={(e) => {
                    if (!e.open) setIsCreateModalOpen(false)
                }}
            >
                <Button onClick={() => setIsCreateModalOpen(true)}>
                    Nuovo cliente
                </Button>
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
                                    variant="outline"
                                    onClick={() => setIsCreateModalOpen(false)}
                                >
                                    Annulla
                                </Button>
                            </Dialog.Footer>
                        </Dialog.Content>
                    </Dialog.Positioner>
                </Portal>
            </Dialog.Root>
            <section>
                <h2>Persone fisiche</h2>
                {individualCustomers.length === 0 ? (
                    <p>Nessuna persona fisica registrata.</p>
                ) : (
                    <ul>
                        {individualCustomers.map((customer) => (
                            <li key={customer.id}>
                                {customer.first_name} {customer.last_name}
                                {' - '}
                                {customer.email}
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <section>
                <h2>Aziende</h2>
                {businessCustomers.length === 0 ? (
                    <p>Nessuna azienda registrata.</p>
                ) : (
                    <ul>
                        {businessCustomers.map((customer) => (
                            <li key={customer.id}>
                                {customer.business_name}
                                {' - '}
                                {customer.vat_number}
                                {' - '}
                                {customer.email}
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    )
}

export default Customers