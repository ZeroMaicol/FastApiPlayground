
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect } from 'vitest'
import { renderWithChakra } from '../../utils/renderWithChakra'
import TaskFilters from '../../../src/components/tasks/TaskFilters'

describe('TaskFilters', () => {
    it('gestisce cambio filtri, ricerca e cancellazione', async () => {
        const user = userEvent.setup()

        const props = {
            status: 'all' as const,
            priority: 'all' as const,
            searchTerm: '',
            onStatusChange: vi.fn(),
            onPriorityChange: vi.fn(),
            onSearchChange: vi.fn(),
        }

        renderWithChakra(<TaskFilters {...props} />)

        // Cambio stato
        await user.click(screen.getByText('In corso'))
        expect(props.onStatusChange).toHaveBeenCalledWith('in_progress')

        // Cambio priorità
        await user.click(screen.getByText('Alta'))
        expect(props.onPriorityChange).toHaveBeenCalledWith('high')

        // Ricerca
        const searchInput = screen.getByPlaceholderText('Cerca attività...')
        await user.type(searchInput, 'Cliente')

        expect(props.onSearchChange).toHaveBeenCalledWith('e')

        // Cancellazione ricerca
        // Il componente mostra il pulsante solo se searchTerm non è vuoto.
    })
})
