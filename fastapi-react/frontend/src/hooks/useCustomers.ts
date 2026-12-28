import { useEffect, useState } from 'react'
import { getCustomers, assignCustomer } from '../services/customerService'
import type { Customer } from '../services/customerService'

export function useCustomers() {
    const [customers, setCustomers] = useState<Customer[]>([])
    const [customersError, setCustomersError] = useState(false)
    const [customersLoaded, setCustomersLoaded] = useState(false)

    async function handleCustomerAssigned(
        customerId: number,
        userId: number | null
    ) {
        const updatedCustomer = await assignCustomer(customerId, userId)

        setCustomers(prevCustomers =>
            prevCustomers.map(customer =>
                customer.id === updatedCustomer.id
                    ? updatedCustomer
                    : customer
            )
        )

        return updatedCustomer
    }

    useEffect(() => {
        async function loadCustomers() {
            try {
                const data = await getCustomers()
                setCustomers(data)
            } catch (error) {
                console.error('Errore nel recupero clienti:', error)
                setCustomersError(true)
            } finally {
                setCustomersLoaded(true)
            }
        }
        loadCustomers()
    }, [])

    return {
        customers,
        setCustomers,
        customersError,
        customersLoaded,
        handleCustomerAssigned
    }
}