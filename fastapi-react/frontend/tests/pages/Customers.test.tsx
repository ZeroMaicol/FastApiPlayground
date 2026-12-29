import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

import { renderWithChakra } from '../utils/renderWithChakra'
import Customers from '../../src/pages/Customers'
import { useCustomers } from '../../src/hooks/useCustomers'
import { useAuth } from '../../src/context/AuthContext'
import type { Customer } from '../../src/services/customerService'

vi.mock('../../src/hooks/useCustomers', () => ({
    useCustomers: vi.fn(),
}))

vi.mock('../../src/context/AuthContext', () => ({
    useAuth: vi.fn(),
}))

vi.mock('../../src/components/customers/IndividualCustomerForm', () => ({
    default: () => <div>Individual form</div>,
}))

vi.mock('../../src/components/customers/BusinessCustomerForm', () => ({
    default: () => <div>Business form</div>,
}))

vi.mock('../../src/components/customers/CustomerDetails', () => ({
    default: ({ customer }: { customer: Customer }) => (
        <div>Dettagli: {
            customer.customer_type === 'individual'
                ? customer.first_name
                : customer.business_name
        }</div>
    ),
}))

const individualCustomer = {
    id: 1,
    customer_type: 'individual',
    first_name: 'Mario',
    last_name: 'Rossi',
    tax_code: 'RSSMRA80A01H501U',
    email: 'mario@test.it',
    phone: '123456789',
    address: 'Roma',
    assigned_user_id: 2,
    assigned_user: { id: 2, email: 'employee@test.it' },
} as Customer

const businessCustomer = {
    id: 2,
    customer_type: 'business',
    business_name: 'Azienda Test',
    vat_number: '12345678901',
    pec: 'azienda@pec.it',
    sdi_code: 'ABC1234',
    email: 'info@azienda.it',
    phone: '123456789',
    address: 'Milano',
    organization_id: 1,
    assigned_user_id: null,
    assigned_user: null,
} as Customer

const mockSetCustomers = vi.fn()

function renderPage(customers: Customer[] = [
    individualCustomer,
    businessCustomer,
]) {
    vi.mocked(useAuth).mockReturnValue({
        user: {
            id: 1,
            role: 'admin',
            email: 'admin@test.it',
        },
    } as ReturnType<typeof useAuth>)

    vi.mocked(useCustomers).mockReturnValue({
        customers,
        setCustomers: mockSetCustomers,
        customersError: null,
        customersLoaded: true,
        handleCustomerAssigned: vi.fn(),
    } as unknown as ReturnType<typeof useCustomers>)

    return renderWithChakra(
        <MemoryRouter>
            <Customers />
        </MemoryRouter>
    )
}

describe('Customers', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('renders individual and business customers', () => {
        renderPage()

        expect(screen.getByText('Mario Rossi')).toBeInTheDocument()
        expect(screen.getByText('Azienda Test')).toBeInTheDocument()
        expect(screen.getByRole('heading', {name: /Persone fisiche/})).toBeInTheDocument()
        expect(screen.getByRole('heading', {name: /Aziende/})).toBeInTheDocument()
    })

    it('shows empty messages when there are no customers', () => {
        renderPage([])

        expect(
            screen.getByText('Nessuna persona fisica registrata.')
        ).toBeInTheDocument()

        expect(
            screen.getByText('Nessuna azienda registrata.')
        ).toBeInTheDocument()
    })

    it('filters customers by search term', async () => {
        const user = userEvent.setup()
        renderPage()

        await user.type(
            screen.getByPlaceholderText('Cerca cliente...'),
            'Mario'
        )

        expect(screen.getByText('Mario Rossi')).toBeInTheDocument()
        expect(screen.queryByText('Azienda Test')).not.toBeInTheDocument()
    })

    it('filters customers by type', async () => {
        const user = userEvent.setup()
        renderPage()

        await user.click(screen.getByRole('radio', { name: 'Aziende' }))

        expect(screen.getByText('Azienda Test')).toBeInTheDocument()
        expect(screen.queryByText('Mario Rossi')).not.toBeInTheDocument()
    })

    it('filters unassigned customers', async () => {
        const user = userEvent.setup()
        renderPage()

        await user.click(
            screen.getByRole('radio', { name: 'Non assegnati' })
        )

        expect(screen.getByText('Azienda Test')).toBeInTheDocument()
        expect(screen.queryByText('Mario Rossi')).not.toBeInTheDocument()
    })

    it('opens the create customer dialog', async () => {
        const user = userEvent.setup()
        renderPage()

        await user.click(
            screen.getByRole('button', { name: 'Nuovo cliente' })
        )

        expect(screen.getByRole('heading', {name: /Nuovo cliente/})).toBeInTheDocument()
        expect(screen.getByText('Individual form')).toBeInTheDocument()
    })

    it('switches between individual and business forms', async () => {
        const user = userEvent.setup()
        renderPage()

        await user.click(
            screen.getByRole('button', { name: 'Nuovo cliente' })
        )

        await user.click(screen.getByText('Azienda'))

        expect(screen.getByText('Business form')).toBeInTheDocument()
        expect(screen.queryByText('Individual form')).not.toBeInTheDocument()
    })

    it('opens customer details when clicking a customer', async () => {
        const user = userEvent.setup()
        renderPage()

        await user.click(screen.getByText('Mario Rossi'))

        expect(screen.getByText('Dettagli cliente')).toBeInTheDocument()
        expect(screen.getByText('Dettagli: Mario')).toBeInTheDocument()
    })
})