import { useCallback, useEffect, useState } from 'react'

import {
    getDashboardSummary,
    type DashboardSummary,
} from '../services/dashboardService'


export function useDashboard() {
    const [summary, setSummary] = useState<DashboardSummary | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const loadSummary = useCallback(async () => {
        setLoading(true)
        setError('')

        try {
            const data = await getDashboardSummary()
            setSummary(data)
        } catch {
            setError('Errore durante il caricamento delle statistiche.')
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        loadSummary()
    }, [loadSummary])

    return {
        summary,
        loading,
        error,
        loadSummary,
    }
}