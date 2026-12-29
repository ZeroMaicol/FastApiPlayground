
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithChakra } from '../../utils/renderWithChakra'
import CustomerAssignment from '../../../src/components/customers/CustomerAssignment'
import { getUsers } from '../../../src/services/userService'
import type { Customer } from '../../../src/services/customerService'
import type { User } from '../../../src/services/userService'
const mockUseAuth = vi.fn()

vi.mock('../../../src/context/AuthContext', () => ({
    useAuth: () => mockUseAuth(),
}))

vi.mock('../../../src/services/userService', () => ({
    getUsers: vi.fn(),
}))

const customer = {
    id: 1,
    customer_type: 'individual',
    first_name: 'Mario',
    last_name: 'Rossi',
    tax_code: 'RSSMRA80A01H501U',
    email: 'mario@test.it',
    phone: null,
    address: null,
    assigned_user_id: 1,
    assigned_user: {
        id: 1,
        email: 'admin@test.it',
        role: 'admin',
    },
} as Customer

const users: User[] = [
    { id: 1, email: 'admin@test.it', role: 'admin', organization_id: 1 },
    { id: 2, email: 'employee@test.it', role: 'employee', organization_id: 1 },
    { id: 3, email: 'otheradmin@test.it', role: 'admin', organization_id: 1 },
]

describe('CustomerAssignment', () => {
    beforeEach(() => {
        vi.clearAllMocks()

        mockUseAuth.mockReturnValue({
            user: {
                id: 1,
                email: 'admin@test.it',
                role: 'admin',
            },
        })

        vi.mocked(getUsers).mockResolvedValue(users)
    })

    it('renders available employees and current admin', async () => {
        renderWithChakra(
            <CustomerAssignment
                customer={customer}
                onCustomerAssigned={vi.fn()}
            />
        )

        await screen.findByRole('option', {
            name: 'employee@test.it (employee)',
        })

        expect(
            screen.getByRole('option', { name: 'admin@test.it (admin)' })
        ).toBeInTheDocument()

        expect(
            screen.queryByRole('option', {
                name: 'otheradmin@test.it (admin)',
            })
        ).not.toBeInTheDocument()
    })

    it('assigns the customer to the selected employee', async () => {
        const user = userEvent.setup()
        const onCustomerAssigned = vi.fn().mockResolvedValue(customer)

        renderWithChakra(
            <CustomerAssignment
                customer={customer}
                onCustomerAssigned={onCustomerAssigned}
            />
        )

        await screen.findByRole('option', {
            name: 'employee@test.it (employee)',
        })

        await user.selectOptions(
            screen.getByRole('combobox'),
            '2'
        )

        await user.click(
            screen.getByRole('button', { name: 'Salva assegnazione' })
        )

        await waitFor(() => {
            expect(onCustomerAssigned).toHaveBeenCalledWith(1, 2)
        })
    })

    it('removes the customer assignment', async () => {
        const user = userEvent.setup()
        const onCustomerAssigned = vi.fn().mockResolvedValue(customer)

        renderWithChakra(
            <CustomerAssignment
                customer={customer}
                onCustomerAssigned={onCustomerAssigned}
            />
        )

        await screen.findByRole('option', {
            name: 'employee@test.it (employee)',
        })

        await user.selectOptions(
            screen.getByRole('combobox'),
            ''
        )

        await user.click(
            screen.getByRole('button', { name: 'Salva assegnazione' })
        )

        await waitFor(() => {
            expect(onCustomerAssigned).toHaveBeenCalledWith(1, null)
        })
    })

    it('shows an error when loading users fails', async () => {
        vi.mocked(getUsers).mockRejectedValueOnce(
            new Error('Network error')
        )

        renderWithChakra(
            <CustomerAssignment
                customer={customer}
                onCustomerAssigned={vi.fn()}
            />
        )

        expect(
            await screen.findByText('Impossibile caricare gli utenti.')
        ).toBeInTheDocument()
    })

    it('shows an error when customer assignment fails', async () => {
        const user = userEvent.setup()
        const onCustomerAssigned = vi.fn().mockRejectedValue(
            new Error('Network error')
        )

        renderWithChakra(
            <CustomerAssignment
                customer={customer}
                onCustomerAssigned={onCustomerAssigned}
            />
        )

        await screen.findByRole('option', {
            name: 'employee@test.it (employee)',
        })

        await user.selectOptions(
            screen.getByRole('combobox'),
            '2'
        )

        await user.click(
            screen.getByRole('button', { name: 'Salva assegnazione' })
        )

        expect(
            await screen.findByText(
                'Impossibile aggiornare l’assegnazione.'
            )
        ).toBeInTheDocument()
    })
})
