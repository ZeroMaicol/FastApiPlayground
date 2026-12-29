import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

import { renderWithChakra } from '../../utils/renderWithChakra'
import RecentCustomerNotes from '../../../src/components/dashboard/RecentCustomerNotes'
import { getRecentCustomerNotes } from '../../../src/services/customerNoteService'

const mockNavigate = vi.fn()

vi.mock('../../../src/services/customerNoteService', () => ({
    getRecentCustomerNotes: vi.fn(),
}))

vi.mock('react-router-dom', async (importOriginal) => {
    const actual = await importOriginal<typeof import('react-router-dom')>()

    return {
        ...actual,
        useNavigate: () => mockNavigate,
    }
})

const individualNote = {
    id: 1,
    customer_id: 10,
    content: 'Chiamare il cliente domani',
    updated_at: '2026-12-29T10:00:00',
    created_at: '2026-12-29T09:00:00',
    user_id: 1,
    user: {
        id: 1,
        email: 'employee@test.it',
        organization_id: 1,
        role: 'employee',
    },
    customer: {
        id: 10,
        customer_type: 'individual' as const,
        email: 'mario@test.it',
        phone: '3331234567',
        address: 'Via Roma 10',
        first_name: 'Mario',
        last_name: 'Rossi',
        tax_code: 'RSSMRA80A01H501U',
        assigned_user_id: 1,
    },
}

const businessNote = {
    id: 2,
    customer_id: 20,
    content: 'Inviare preventivo',
    updated_at: '2026-12-29T11:00:00',
    customer: {
        id: 20,
        customer_type: 'business' as const,
        email: 'azienda@test.it',
        phone: '3331234567',
        address: 'Via Milano 20',
        business_name: 'Azienda Test',
        vat_number: '12345678901',
        pec: null,
        sdi_code: null,
        assigned_user_id: 1,
    },
    user_id: 1,
    user: {
        id: 1,
        email: 'employee@test.it',
        organization_id: 1,
        role: 'employee',
    },
    created_at: '2026-12-29T09:00:00',
}

function renderComponent() {
    return renderWithChakra(
        <MemoryRouter>
            <RecentCustomerNotes />
        </MemoryRouter>
    )
}

describe('RecentCustomerNotes', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.mocked(getRecentCustomerNotes).mockResolvedValue([
            individualNote,
            businessNote,
        ])
    })

    it('shows loading state', () => {
        vi.mocked(getRecentCustomerNotes).mockReturnValue(
            new Promise(() => { })
        )

        renderComponent()

        expect(screen.getByText('Caricamento note...')).toBeInTheDocument()
    })

    it('renders recent notes', async () => {
        renderComponent()

        expect(
            await screen.findByText('Chiamare il cliente domani')
        ).toBeInTheDocument()

        expect(
            screen.getByText('Inviare preventivo')
        ).toBeInTheDocument()
    })

    it('shows the individual customer name', async () => {
        renderComponent()

        expect(
            await screen.findByText('Mario Rossi')
        ).toBeInTheDocument()
    })

    it('shows the business customer name', async () => {
        renderComponent()

        expect(
            await screen.findByText('Azienda Test')
        ).toBeInTheDocument()
    })

    it('shows an empty message when there are no notes', async () => {
        vi.mocked(getRecentCustomerNotes).mockResolvedValueOnce([])

        renderComponent()

        expect(
            await screen.findByText('Non hai ancora creato note.')
        ).toBeInTheDocument()
    })

    it('shows an error when loading notes fails', async () => {
        vi.mocked(getRecentCustomerNotes).mockRejectedValueOnce(
            new Error('Network Error')
        )

        renderComponent()

        expect(
            await screen.findByText(
                'Impossibile caricare le note recenti.'
            )
        ).toBeInTheDocument()
    })

    it('navigates to the correct customer', async () => {
        const user = userEvent.setup()

        renderComponent()

        await screen.findByText('Mario Rossi')

        const buttons = screen.getAllByRole('button', {
            name: 'Vai al cliente',
        })

        await user.click(buttons[0])

        await waitFor(() => {
            expect(mockNavigate).toHaveBeenCalledWith('/customers', {
                state: { customerId: 10 },
            })
        })
    })
})