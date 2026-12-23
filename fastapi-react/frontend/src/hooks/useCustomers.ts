import { useEffect, useState } from 'react'
import { getCustomers } from '../services/customerService'
import type { Customer } from '../services/customerService'

export function useCustomers() {
    const [customers, setCustomers] = useState<Customer[]>([])
    const [customersError, setCustomersError] = useState(false)
    const [customersLoaded, setCustomersLoaded] = useState(false)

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
    }
}