
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithChakra } from '../../utils/renderWithChakra'
import CustomerNotes from '../../../src/components/customers/CustomerNotes'
import {
    getCustomerNotes,
    createCustomerNote,
    updateCustomerNote,
    deleteCustomerNote,
} from '../../../src/services/customerNoteService'
import type { CustomerNote } from '../../../src/services/customerNoteService'

vi.mock('../../../src/services/customerNoteService', () => ({
    getCustomerNotes: vi.fn(),
    createCustomerNote: vi.fn(),
    updateCustomerNote: vi.fn(),
    deleteCustomerNote: vi.fn(),
}))

const note = {
    id: 10,
    customer_id: 1,
    user_id: 2,
    content: 'Nota originale',
    created_at: '2026-12-29T10:00:00',
    updated_at: '2026-12-29T10:00:00',
    user: {
        id: 2,
        email: 'employee@test.it',
    },
} as CustomerNote

const defaultProps = {
    customerId: 1,
    userId: 2,
    userRole: 'employee',
    assignedUserId: 2,
}

describe('CustomerNotes', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.mocked(getCustomerNotes).mockResolvedValue([note])
        vi.mocked(createCustomerNote).mockResolvedValue(note)
        vi.mocked(updateCustomerNote).mockResolvedValue(note)
        vi.mocked(deleteCustomerNote).mockResolvedValue(undefined)
    })

    it('loads and displays customer notes', async () => {
        renderWithChakra(<CustomerNotes {...defaultProps} />)

        expect(await screen.findByText('Nota originale')).toBeInTheDocument()
        expect(screen.getByText('employee@test.it')).toBeInTheDocument()
        expect(getCustomerNotes).toHaveBeenCalledWith(1)
    })

    it('shows an error when loading notes fails', async () => {
        vi.mocked(getCustomerNotes).mockRejectedValueOnce(new Error())

        renderWithChakra(<CustomerNotes {...defaultProps} />)

        expect(
            await screen.findByText('Errore durante il caricamento delle note.')
        ).toBeInTheDocument()
    })

    it('does not allow an unassigned employee to create notes', async () => {
        renderWithChakra(
            <CustomerNotes {...defaultProps} assignedUserId={3} />
        )

        await screen.findByText('Nota originale')

        expect(
            screen.queryByPlaceholderText('Scrivi una nuova nota...')
        ).not.toBeInTheDocument()
    })

    it('creates a note successfully', async () => {
        const user = userEvent.setup()

        const createdNote = {
            ...note,
            id: 11,
            content: 'Nuova nota',
        }

        vi.mocked(createCustomerNote).mockResolvedValueOnce(createdNote)

        renderWithChakra(<CustomerNotes {...defaultProps} />)

        await screen.findByText('Nota originale')

        await user.type(
            screen.getByPlaceholderText('Scrivi una nuova nota...'),
            'Nuova nota'
        )

        await user.click(screen.getByRole('button', { name: 'Aggiungi nota' }))

        expect(createCustomerNote).toHaveBeenCalledWith(1, {
            content: 'Nuova nota',
        })

        expect(await screen.findByText('Nuova nota')).toBeInTheDocument()
    })

    it('shows an error when note creation fails', async () => {
        const user = userEvent.setup()
        vi.mocked(createCustomerNote).mockRejectedValueOnce(new Error())

        renderWithChakra(<CustomerNotes {...defaultProps} />)

        await screen.findByText('Nota originale')

        await user.type(
            screen.getByPlaceholderText('Scrivi una nuova nota...'),
            'Nuova nota'
        )

        await user.click(screen.getByRole('button', { name: 'Aggiungi nota' }))

        expect(
            await screen.findByText('Errore durante il salvataggio della nota.')
        ).toBeInTheDocument()
    })

    it('updates a note successfully', async () => {
        const user = userEvent.setup()

        const updatedNote = {
            ...note,
            content: 'Nota modificata',
        }

        vi.mocked(updateCustomerNote).mockResolvedValueOnce(updatedNote)

        renderWithChakra(<CustomerNotes {...defaultProps} />)

        await screen.findByText('Nota originale')
        await user.click(screen.getByRole('button', { name: 'Modifica' }))

        const textarea = screen.getByDisplayValue('Nota originale')
        await user.clear(textarea)
        await user.type(textarea, 'Nota modificata')

        await user.click(screen.getByRole('button', { name: 'Salva' }))

        await waitFor(() => {
            expect(updateCustomerNote).toHaveBeenCalledWith(1, 10, {
                content: 'Nota modificata',
            })
        })

        expect(await screen.findByText('Nota modificata')).toBeInTheDocument()
    })

    it('does not allow an employee to edit another user note', async () => {
        renderWithChakra(
            <CustomerNotes {...defaultProps} userId={3} />
        )

        await screen.findByText('Nota originale')

        expect(
            screen.queryByRole('button', { name: 'Modifica' })
        ).not.toBeInTheDocument()

        expect(
            screen.queryByRole('button', { name: 'Elimina' })
        ).not.toBeInTheDocument()
    })

    it('opens the delete confirmation dialog', async () => {
        const user = userEvent.setup()

        renderWithChakra(<CustomerNotes {...defaultProps} />)

        await screen.findByText('Nota originale')

        await user.click(screen.getByRole('button', { name: 'Elimina' }))

        expect(
            screen.getByText('Eliminare la nota?')
        ).toBeInTheDocument()

        expect(deleteCustomerNote).not.toHaveBeenCalled()
    })

    it('deletes a note after confirmation', async () => {
        const user = userEvent.setup()

        renderWithChakra(<CustomerNotes {...defaultProps} />)

        await screen.findByText('Nota originale')

        await user.click(screen.getByRole('button', { name: 'Elimina' }))

        const confirmButton = await screen.findByRole('button', {
            name: 'Elimina',
        })

        await user.click(confirmButton)
        
        await waitFor(() => {
            expect(deleteCustomerNote).toHaveBeenCalledWith(1, 10)
        })

        await waitFor(() => {
            expect(screen.queryByText('Nota originale')).not.toBeInTheDocument()
        })
    })

    it('shows an error when note deletion fails', async () => {
        const user = userEvent.setup()
        vi.mocked(deleteCustomerNote).mockRejectedValueOnce(new Error())

        renderWithChakra(<CustomerNotes {...defaultProps} />)

        await screen.findByText('Nota originale')

        await user.click(screen.getByRole('button', { name: 'Elimina' }))

        const confirmButton = await screen.findByRole('button', {
            name: 'Elimina',
        })

        await user.click(confirmButton)

        expect(
            await screen.findByText('Errore durante l eliminazione della nota.')
        ).toBeInTheDocument()

        expect(screen.getByText('Nota originale')).toBeInTheDocument()
    })
})
