import { useEffect, useState } from 'react'
import {
    getCustomerNoteStatistics,
    type CustomerNoteStatistics,
} from '../services/customerNoteService'

export function useCustomerNoteStatistics() {
    const [statistics, setStatistics] = useState<CustomerNoteStatistics | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(false)

    useEffect(() => {
        async function loadStatistics() {
            try {
                const data = await getCustomerNoteStatistics()
                setStatistics(data)
            } catch (error) {
                console.error('Errore nel recupero delle statistiche:', error)
                setError(true)
            } finally {
                setLoading(false)
            }
        }

        loadStatistics()
    }, [])

    return {
        statistics,
        loading,
        error,
    }
}