import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CustomerDetails from '../../../src/components/customers/CustomerDetails'
import type { Customer } from '../../../src/services/customerService'
import { renderWithChakra } from '../../utils/renderWithChakra'
import { deleteCustomer, updateIndividualCustomer, updateBusinessCustomer } from '../../../src/services/customerService'

const mockUseAuth = vi.fn()

vi.mock('../../../src/context/AuthContext', () => ({
    useAuth: () => mockUseAuth(),
}))

vi.mock('../../../src/components/customers/CustomerAssignment', () => ({
    default: () => <div>Customer Assignment</div>,
}))

vi.mock('../../../src/components/customers/CustomerNotesDialog', () => ({
    default: () => null,
}))

vi.mock('../../../src/services/customerService', () => ({
    updateIndividualCustomer: vi.fn(),
    updateBusinessCustomer: vi.fn(),
    deleteCustomer: vi.fn(),
}))

const individualCustomer: Customer = {
    id: 1,
    customer_type: 'individual',
    first_name: 'Mario',
    last_name: 'Rossi',
    tax_code: 'RSSMRA80A01H501U',
    email: 'mario@test.it',
    phone: '3331234567',
    address: 'Via Roma 10',
    assigned_user_id: 1,
    assigned_user: {
        id: 1,
        email: 'admin@test.it',
        role: 'admin',
    },
}

const businessCustomer: Customer = {
    id: 2,
    customer_type: 'business',
    business_name: 'Rossi S.r.l.',
    vat_number: '12345678901',
    pec: 'rossi@pec.it',
    sdi_code: 'ABC1234',
    email: 'info@rossi.it',
    phone: null,
    address: null,
    assigned_user_id: null,
    assigned_user: null,
}

describe('CustomerDetails', () => {
    it('renders individual customer details', () => {
        mockUseAuth.mockReturnValue({
            user: {
                id: 1,
                role: 'admin',
                email: 'admin@test.it',
            },
        })
        renderWithChakra(
            <CustomerDetails
                customer={individualCustomer}
                onCustomerUpdated={vi.fn()}
                onCustomerAssigned={vi.fn()}
                onCustomerDeleted={vi.fn()}
            />
        )

        expect(screen.getByText('Mario')).toBeInTheDocument()
        expect(screen.getByText('Rossi')).toBeInTheDocument()
        expect(screen.getByText('RSSMRA80A01H501U')).toBeInTheDocument()
        expect(screen.getByText('mario@test.it')).toBeInTheDocument()
        expect(screen.getByText('3331234567')).toBeInTheDocument()
        expect(screen.getByText('Via Roma 10')).toBeInTheDocument()
        expect(screen.getByText('Dati persona fisica')).toBeInTheDocument()
    })

    it('renders business customer details', () => {
        mockUseAuth.mockReturnValue({
            user: {
                id: 1,
                role: 'admin',
                email: 'admin@test.it',
            },
        })
        renderWithChakra(
            <CustomerDetails
                customer={businessCustomer}
                onCustomerUpdated={vi.fn()}
                onCustomerAssigned={vi.fn()}
                onCustomerDeleted={vi.fn()}
            />
        )

        expect(screen.getByText('Rossi S.r.l.')).toBeInTheDocument()
        expect(screen.getByText('12345678901')).toBeInTheDocument()
        expect(screen.getByText('rossi@pec.it')).toBeInTheDocument()
        expect(screen.getByText('ABC1234')).toBeInTheDocument()
        expect(screen.getByText('Dati azienda')).toBeInTheDocument()
        expect(screen.getAllByText('Non specificato')).toHaveLength(2)
    })

    it('allows an employee to edit an assigned customer', () => {
        mockUseAuth.mockReturnValue({
            user: {
                id: 2,
                role: 'employee',
                email: 'employee@test.it',
            },
        })

        renderWithChakra(
            <CustomerDetails
                customer={{
                    ...individualCustomer,
                    assigned_user_id: 2,
                }}
                onCustomerUpdated={vi.fn()}
                onCustomerAssigned={vi.fn()}
                onCustomerDeleted={vi.fn()}
            />
        )

        expect(
            screen.getByRole('button', { name: 'Modifica' })
        ).toBeInTheDocument()
    })

    it('does not allow an employee to edit a customer assigned to another user', () => {
        mockUseAuth.mockReturnValue({
            user: {
                id: 2,
                role: 'employee',
                email: 'employee@test.it',
            },
        })

        renderWithChakra(
            <CustomerDetails
                customer={individualCustomer}
                onCustomerUpdated={vi.fn()}
                onCustomerAssigned={vi.fn()}
                onCustomerDeleted={vi.fn()}
            />
        )

        expect(
            screen.queryByRole('button', { name: 'Modifica' })
        ).not.toBeInTheDocument()
    })

    it('allows an admin to edit any customer', () => {
        mockUseAuth.mockReturnValue({
            user: {
                id: 1,
                role: 'admin',
                email: 'admin@test.it',
            },
        })

        renderWithChakra(
            <CustomerDetails
                customer={{
                    ...individualCustomer,
                    assigned_user_id: 2,
                }}
                onCustomerUpdated={vi.fn()}
                onCustomerAssigned={vi.fn()}
                onCustomerDeleted={vi.fn()}
            />
        )

        expect(
            screen.getByRole('button', { name: 'Modifica' })
        ).toBeInTheDocument()
    })

    it('does not show the delete button to an employee', () => {
        mockUseAuth.mockReturnValue({
            user: {
                id: 2,
                role: 'employee',
                email: 'employee@test.it',
            },
        })

        renderWithChakra(
            <CustomerDetails
                customer={individualCustomer}
                onCustomerUpdated={vi.fn()}
                onCustomerAssigned={vi.fn()}
                onCustomerDeleted={vi.fn()}
            />
        )

        expect(
            screen.queryByRole('button', { name: 'Elimina cliente' })
        ).not.toBeInTheDocument()
    })

    it('shows the delete button to an admin', () => {
        mockUseAuth.mockReturnValue({
            user: {
                id: 1,
                role: 'admin',
                email: 'admin@test.it',
            },
        })

        renderWithChakra(
            <CustomerDetails
                customer={individualCustomer}
                onCustomerUpdated={vi.fn()}
                onCustomerAssigned={vi.fn()}
                onCustomerDeleted={vi.fn()}
            />
        )

        expect(
            screen.getByRole('button', { name: 'Elimina cliente' })
        ).toBeInTheDocument()
    })

    it('opens the delete confirmation dialog', async () => {
        mockUseAuth.mockReturnValue({
            user: {
                id: 1,
                role: 'admin',
                email: 'admin@test.it',
            },
        })

        const user = userEvent.setup()

        renderWithChakra(
            <CustomerDetails
                customer={individualCustomer}
                onCustomerUpdated={vi.fn()}
                onCustomerAssigned={vi.fn()}
                onCustomerDeleted={vi.fn()}
            />
        )

        await user.click(
            screen.getByRole('button', { name: 'Elimina cliente' })
        )
        expect(
            vi.mocked(deleteCustomer)
        ).not.toHaveBeenCalled()

        expect(
            screen.getByText(/Sei sicuro di voler eliminare questo cliente/)
        ).toBeInTheDocument()
    })

    it('deletes the customer after confirmation', async () => {
        mockUseAuth.mockReturnValue({
            user: {
                id: 1,
                role: 'admin',
                email: 'admin@test.it',
            },
        })

        vi.mocked(deleteCustomer).mockResolvedValueOnce(undefined)

        const user = userEvent.setup()
        const onCustomerDeleted = vi.fn()

        renderWithChakra(
            <CustomerDetails
                customer={individualCustomer}
                onCustomerUpdated={vi.fn()}
                onCustomerAssigned={vi.fn()}
                onCustomerDeleted={onCustomerDeleted}
            />
        )

        await user.click(
            screen.getByRole('button', { name: 'Elimina cliente' })
        )

        await user.click(
            screen.getByRole('button', { name: 'Conferma eliminazione' })
        )

        expect(deleteCustomer).toHaveBeenCalledWith(1)
        expect(onCustomerDeleted).toHaveBeenCalledWith(1)
    })

    it('shows an error when customer deletion fails', async () => {
        mockUseAuth.mockReturnValue({
            user: {
                id: 1,
                role: 'admin',
                email: 'admin@test.it',
            },
        })

        vi.mocked(deleteCustomer).mockRejectedValueOnce({
            isAxiosError: true,
            response: {
                data: {
                    detail: 'Cliente non trovato',
                },
            },
        })

        const user = userEvent.setup()
        const onCustomerDeleted = vi.fn()

        renderWithChakra(
            <CustomerDetails
                customer={individualCustomer}
                onCustomerUpdated={vi.fn()}
                onCustomerAssigned={vi.fn()}
                onCustomerDeleted={onCustomerDeleted}
            />
        )

        await user.click(
            screen.getByRole('button', { name: 'Elimina cliente' })
        )

        await user.click(
            screen.getByRole('button', { name: 'Conferma eliminazione' })
        )

        expect(
            await screen.findByText('Cliente non trovato')
        ).toBeInTheDocument()

        expect(onCustomerDeleted).not.toHaveBeenCalled()
    })

    it('updates an individual customer successfully', async () => {
        mockUseAuth.mockReturnValue({
            user: {
                id: 1,
                role: 'admin',
                email: 'admin@test.it',
            },
        })

        const updatedCustomer = {
            ...individualCustomer,
            first_name: 'Luigi',
        }

        vi.mocked(updateIndividualCustomer).mockResolvedValueOnce(updatedCustomer)

        const user = userEvent.setup()
        const onCustomerUpdated = vi.fn()

        renderWithChakra(
            <CustomerDetails
                customer={individualCustomer}
                onCustomerUpdated={onCustomerUpdated}
                onCustomerAssigned={vi.fn()}
                onCustomerDeleted={vi.fn()}
            />
        )

        await user.click(screen.getByRole('button', { name: 'Modifica' }))

        const firstNameInput = screen.getByDisplayValue('Mario')
        await user.clear(firstNameInput)
        await user.type(firstNameInput, 'Luigi')
        await user.click(screen.getByRole('button', { name: 'Salva modifiche' }))

        await waitFor(() => {
            expect(updateIndividualCustomer).toHaveBeenCalledWith(
                1,
                expect.objectContaining({
                    first_name: 'Luigi',
                })
            )

            expect(onCustomerUpdated).toHaveBeenCalledWith(updatedCustomer)
        })
    })

    it('updates a business customer successfully', async () => {
        mockUseAuth.mockReturnValue({
            user: {
                id: 1,
                role: 'admin',
                email: 'admin@test.it',
            },
        })

        const updatedCustomer = {
            ...businessCustomer,
            business_name: 'Nuova Ragione Sociale S.r.l.',
        }

        vi.mocked(updateBusinessCustomer).mockResolvedValueOnce(updatedCustomer)

        const user = userEvent.setup()
        const onCustomerUpdated = vi.fn()

        renderWithChakra(
            <CustomerDetails
                customer={businessCustomer}
                onCustomerUpdated={onCustomerUpdated}
                onCustomerAssigned={vi.fn()}
                onCustomerDeleted={vi.fn()}
            />
        )

        await user.click(screen.getByRole('button', { name: 'Modifica' }))

        const businessNameInput = screen.getByDisplayValue('Rossi S.r.l.')
        await user.clear(businessNameInput)
        await user.type(businessNameInput, 'Nuova Ragione Sociale S.r.l.')

        await user.click(screen.getByRole('button', { name: 'Salva modifiche' }))

        await waitFor(() => {
            expect(updateBusinessCustomer).toHaveBeenCalledWith(
                2,
                expect.objectContaining({
                    business_name: 'Nuova Ragione Sociale S.r.l.',
                })
            )

            expect(onCustomerUpdated).toHaveBeenCalledWith(updatedCustomer)
        })
    })

    it('shows a backend error when updating an individual customer fails', async () => {
        mockUseAuth.mockReturnValue({
            user: {
                id: 1,
                role: 'admin',
                email: 'admin@test.it',
            },
        })

        vi.mocked(updateIndividualCustomer).mockRejectedValueOnce({
            isAxiosError: true,
            response: {
                status: 409,
                data: {
                    detail: 'Un cliente con questi dati esiste già.',
                },
            },
        })

        const user = userEvent.setup()
        const onCustomerUpdated = vi.fn()

        renderWithChakra(
            <CustomerDetails
                customer={individualCustomer}
                onCustomerUpdated={onCustomerUpdated}
                onCustomerAssigned={vi.fn()}
                onCustomerDeleted={vi.fn()}
            />
        )

        await user.click(screen.getByRole('button', { name: 'Modifica' }))

        await user.click(screen.getByRole('button', { name: 'Salva modifiche' }))

        expect(
            await screen.findByText('Un cliente con questi dati esiste già.')
        ).toBeInTheDocument()

        expect(onCustomerUpdated).not.toHaveBeenCalled()
    })

    it('shows a backend error when updating a business customer fails', async () => {
        mockUseAuth.mockReturnValue({
            user: {
                id: 1,
                role: 'admin',
                email: 'admin@test.it',
            },
        })

        vi.mocked(updateBusinessCustomer).mockRejectedValueOnce({
            isAxiosError: true,
            response: {
                status: 409,
                data: {
                    detail: 'Un cliente con questi dati esiste già.',
                },
            },
        })

        const user = userEvent.setup()
        const onCustomerUpdated = vi.fn()

        renderWithChakra(
            <CustomerDetails
                customer={businessCustomer}
                onCustomerUpdated={onCustomerUpdated}
                onCustomerAssigned={vi.fn()}
                onCustomerDeleted={vi.fn()}
            />
        )

        await user.click(screen.getByRole('button', { name: 'Modifica' }))
        await user.click(screen.getByRole('button', { name: 'Salva modifiche' }))

        expect(
            await screen.findByText('Un cliente con questi dati esiste già.')
        ).toBeInTheDocument()

        expect(onCustomerUpdated).not.toHaveBeenCalled()
    })

    it('shows validation errors when updating an individual customer fails', async () => {
        mockUseAuth.mockReturnValue({
            user: {
                id: 1,
                role: 'admin',
                email: 'admin@test.it',
            },
        })

        vi.mocked(updateIndividualCustomer).mockRejectedValueOnce({
            isAxiosError: true,
            response: {
                status: 422,
                data: {
                    detail: [
                        { msg: 'String should have at least 2 characters' },
                        { msg: 'Field required' },
                    ],
                },
            },
        })

        const user = userEvent.setup()

        renderWithChakra(
            <CustomerDetails
                customer={individualCustomer}
                onCustomerUpdated={vi.fn()}
                onCustomerAssigned={vi.fn()}
                onCustomerDeleted={vi.fn()}
            />
        )

        await user.click(screen.getByRole('button', { name: 'Modifica' }))
        await user.click(screen.getByRole('button', { name: 'Salva modifiche' }))

        expect(
            await screen.findByText(
                'String should have at least 2 characters, Field required'
            )
        ).toBeInTheDocument()
    })

    it('shows a generic error when updating an individual customer fails unexpectedly', async () => {
        mockUseAuth.mockReturnValue({
            user: {
                id: 1,
                role: 'admin',
                email: 'admin@test.it',
            },
        })

        vi.mocked(updateIndividualCustomer).mockRejectedValueOnce(
            new Error('Unexpected error')
        )

        const user = userEvent.setup()

        renderWithChakra(
            <CustomerDetails
                customer={individualCustomer}
                onCustomerUpdated={vi.fn()}
                onCustomerAssigned={vi.fn()}
                onCustomerDeleted={vi.fn()}
            />
        )

        await user.click(screen.getByRole('button', { name: 'Modifica' }))
        await user.click(screen.getByRole('button', { name: 'Salva modifiche' }))

        expect(
            await screen.findByText('Si è verificato un errore imprevisto.')
        ).toBeInTheDocument()
    })
})
