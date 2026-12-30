
import { Alert, Box, Button, Heading, Spinner, Text, VStack } from '@chakra-ui/react'

import CustomerStats from './CustomerStats'
import TaskStats from './TaskStats'
import '../../assets/styles/dashboard.css'

import type { DashboardSummary as DashboardSummaryType } from '../../services/dashboardService'


interface Props {
    summary: DashboardSummaryType | null
    loading: boolean
    error: string
    onRetry: () => void
}


export default function DashboardSummary({
    summary,
    loading,
    error,
    onRetry,
}: Props) {
    if (loading) {
        return (
            <Box display="flex" justifyContent="center" py={10}>
                <Spinner size="xl" />
            </Box>
        )
    }

    if (error) {
        return (
            <VStack align="stretch" gap={3}>
                <Alert.Root status="error">
                    <Alert.Indicator />
                    <Alert.Title>{error}</Alert.Title>
                </Alert.Root>

                <Button onClick={onRetry} alignSelf="flex-start">
                    Riprova
                </Button>
            </VStack>
        )
    }

    if (!summary) {
        return (
            <Text color="fg.muted">
                Nessuna statistica disponibile.
            </Text>
        )
    }

    return (
        <VStack align="stretch" gap={6}>
            <Heading size="xl">
                Clienti
            </Heading>

            <CustomerStats stats={summary.customers} />

            <TaskStats stats={summary.tasks} />
        </VStack>
    )
}
