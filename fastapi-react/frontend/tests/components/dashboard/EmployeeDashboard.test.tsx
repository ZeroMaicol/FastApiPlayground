import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, fireEvent, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import { renderWithChakra } from '../../utils/renderWithChakra'
import EmployeeDashboard from '../../../src/components/dashboard/EmployeeDashboard'
import { useCustomers } from '../../../src/hooks/useCustomers'
import { useAuth } from '../../../src/context/AuthContext'
import { useCustomerNoteStatistics } from '../../../src/hooks/useCustomerNoteStatistics'
import type { Customer } from '../../../src/services/customerService'

const mockNavigate = vi.fn()

vi.mock('../../../src/hooks/useCustomers', () => ({
    useCustomers: vi.fn(),
}))

vi.mock('../../../src/context/AuthContext', () => ({
    useAuth: vi.fn(),
}))

vi.mock('../../../src/hooks/useCustomerNoteStatistics', () => ({
    useCustomerNoteStatistics: vi.fn(),
}))

vi.mock('../../../src/components/dashboard/RecentCustomerNotes', () => ({
    default: () => <div>Note recenti</div>,
}))

vi.mock('react-router-dom', async (importOriginal) => {
    const actual = await importOriginal<typeof import('react-router-dom')>()

    return {
        ...actual,
        useNavigate: () => mockNavigate,
    }
})

const customers = [
    {
        id: 1,
        customer_type: 'individual',
        first_name: 'Mario',
        last_name: 'Rossi',
        tax_code: 'RSSMRA80A01H501U',
        email: 'mario@test.it',
        phone: '3331234567',
        address: 'Via Roma 10',
        assigned_user_id: 1,
    },
    {
        id: 2,
        customer_type: 'business',
        business_name: 'Azienda Test',
        vat_number: '12345678901',
        pec: 'azienda@pec.it',
        sdi_code: 'ABC1234',
        email: 'info@azienda.it',
        phone: '3331234567',
        address: 'Via Milano 10',
        assigned_user_id: 1,
    },
    {
        id: 3,
        customer_type: 'individual',
        first_name: 'Luigi',
        last_name: 'Verdi',
        tax_code: 'VRDLGU80A01H501U',
        email: 'luigi@test.it',
        phone: '3331234567',
        address: 'Via Torino 10',
        assigned_user_id: 2,
    },
] as Customer[]

function renderDashboard({
    customersLoaded = true,
    customersError = false,
    notesLoading = false,
    notesError = false,
    statistics = {
        notes_today: 3,
        notes_last_7_days: 12,
    },
} = {}) {
    vi.mocked(useAuth).mockReturnValue({
        user: {
            id: 1,
            role: 'employee',
            email: 'employee@test.it',
        },
    } as ReturnType<typeof useAuth>)

    vi.mocked(useCustomers).mockReturnValue({
        customers,
        customersLoaded,
        customersError,
    } as ReturnType<typeof useCustomers>)

    vi.mocked(useCustomerNoteStatistics).mockReturnValue({
        statistics,
        loading: notesLoading,
        error: notesError,
    } as ReturnType<typeof useCustomerNoteStatistics>)

    return renderWithChakra(
        <MemoryRouter>
            <EmployeeDashboard />
        </MemoryRouter>
    )
}

describe('EmployeeDashboard', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('shows customers loading state', () => {
        renderDashboard({ customersLoaded: false })

        expect(screen.getByText('Caricamento clienti...')).toBeInTheDocument()
    })

    it('shows an error when customers fail to load', () => {
        renderDashboard({ customersError: true })

        expect(
            screen.getByText('Impossibile caricare i clienti.')
        ).toBeInTheDocument()
    })

    it('shows the correct number of assigned customers', () => {
        renderDashboard()

        expect(screen.getByText('Clienti assegnati')).toBeInTheDocument()
        expect(screen.getByText('2')).toBeInTheDocument()
    })

    it('shows individual and business customer counts', () => {
        renderDashboard()

        expect(screen.getByText('Persone fisiche')).toBeInTheDocument()
        expect(screen.getByText('Aziende')).toBeInTheDocument()

        const individualCard = screen.getByText('Persone fisiche').parentElement
        const businessCard = screen.getByText('Aziende').parentElement

        expect(within(individualCard!).getByRole('heading', { name: '1' })).toBeInTheDocument()
        expect(within(businessCard!).getByRole('heading', { name: '1' })).toBeInTheDocument()
    })

    it('shows note statistics', () => {
        renderDashboard()

        expect(screen.getByText('Note create oggi')).toBeInTheDocument()
        expect(screen.getByText('Note create negli ultimi 7 giorni')).toBeInTheDocument()
        expect(screen.getByText('3')).toBeInTheDocument()
        expect(screen.getByText('12')).toBeInTheDocument()
    })

    it('hides note statistics while loading or when there is an error', () => {
        renderDashboard({ notesLoading: true })

        expect(screen.queryByText('Note create oggi')).not.toBeInTheDocument()
    })

    it('navigates to customers with the correct filters', () => {
        renderDashboard()

        fireEvent.click(screen.getByText('Clienti assegnati'))

        expect(mockNavigate).toHaveBeenCalledWith('/customers', {
            state: { assignmentFilter: 'mine' },
        })

        fireEvent.click(screen.getByText('Persone fisiche'))

        expect(mockNavigate).toHaveBeenCalledWith('/customers', {
            state: {
                typeFilter: 'individual',
                assignmentFilter: 'mine',
            },
        })

        fireEvent.click(screen.getByText('Aziende'))

        expect(mockNavigate).toHaveBeenCalledWith('/customers', {
            state: {
                typeFilter: 'individual',
                assignmentFilter: 'mine',
            },
        })
    })
})