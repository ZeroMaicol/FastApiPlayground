import { describe, it, expect, vi } from 'vitest'
import { screen } from '@testing-library/react'

import { renderWithChakra } from '../../utils/renderWithChakra'
import DashboardSummary from '../../../src/components/dashboard/DashboardSummary'

import type { DashboardSummary as DashboardSummaryType } from '../../../src/services/dashboardService'

const mockSummary: DashboardSummaryType = {
    customers: {
        total: 15,
    },
    tasks: {
        total: 20,
        todo: 5,
        in_progress: 7,
        completed: 8,
        overdue: 2,
        due_soon: 3,
        by_priority: {
            low: 6,
            medium: 9,
            high: 5,
        },
    },
}

describe('DashboardSummary', () => {
    it('renders customer and task statistics', () => {
        renderWithChakra(
            <DashboardSummary
                summary={mockSummary}
                loading={false}
                error=""
                onRetry={vi.fn()}
            />
        )

        expect(screen.getByText('Clienti')).toBeInTheDocument()
        expect(screen.getByText('Attività')).toBeInTheDocument()
        expect(screen.getAllByText('Totali')).toHaveLength(2)
        expect(screen.getByText('Da fare')).toBeInTheDocument()
        expect(screen.getByText('Completate')).toBeInTheDocument()
        expect(screen.getByText('Priorità')).toBeInTheDocument()

        expect(screen.getByText('15')).toBeInTheDocument() // Clienti totali
        expect(screen.getByText('20')).toBeInTheDocument() // Attività totali
        expect(screen.getByText('7')).toBeInTheDocument()  // In corso
        expect(screen.getByText('8')).toBeInTheDocument()  // Completate
        expect(screen.getByText('2')).toBeInTheDocument()  // Scadute
        expect(screen.getByText('3')).toBeInTheDocument()  // In scadenza
        expect(screen.getByText('6')).toBeInTheDocument()  // Priorità bassa
        expect(screen.getByText('9')).toBeInTheDocument()  // Priorità media
        expect(screen.getAllByText('5')).toHaveLength(2) // Priorità alta + Da fare
    })

    it('shows an error and calls onRetry when retry is clicked', async () => {
        const onRetry = vi.fn()

        renderWithChakra(
            <DashboardSummary
                summary={null}
                loading={false}
                error="Impossibile caricare le statistiche."
                onRetry={onRetry}
            />
        )

        expect(
            screen.getByText('Impossibile caricare le statistiche.')
        ).toBeInTheDocument()

        const retryButton = screen.getByRole('button', {
            name: 'Riprova',
        })

        await import('@testing-library/user-event').then(async ({ default: userEvent }) => {
            const user = userEvent.setup()
            await user.click(retryButton)
        })

        expect(onRetry).toHaveBeenCalledOnce()
    })
})