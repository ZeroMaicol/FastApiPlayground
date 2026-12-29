import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import IndividualCustomerForm from '../../../src/components/customers/IndividualCustomerForm'
import { createIndividualCustomer } from '../../../src/services/customerService'
import { renderWithChakra } from '../../utils/renderWithChakra'

vi.mock('../../../src/services/customerService', () => ({
    createIndividualCustomer: vi.fn(),
}))

describe('IndividualCustomerForm', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('renders all form fields', () => {
        renderWithChakra(
            <IndividualCustomerForm onCustomerCreated={vi.fn()} />
        )
        expect(screen.getByLabelText('Nome')).toBeInTheDocument()
        expect(screen.getByLabelText('Cognome')).toBeInTheDocument()
        expect(screen.getByLabelText('Codice Fiscale')).toBeInTheDocument()
        expect(screen.getByLabelText('Email')).toBeInTheDocument()
        expect(screen.getByLabelText('Telefono')).toBeInTheDocument()
        expect(screen.getByLabelText('Indirizzo')).toBeInTheDocument()
    })
    it('creates an individual customer successfully', async () => {
        const user = userEvent.setup()
        const onCustomerCreated = vi.fn()

        const createdCustomer = {
            id: 1,
            customer_type: 'individual',
            first_name: 'Mario',
            last_name: 'Rossi',
            tax_code: 'RSSMRA80A01H501U',
            email: 'mario@example.com',
            phone: '3331234567',
            address: 'Via Roma 1',
        }

        vi.mocked(createIndividualCustomer).mockResolvedValue(createdCustomer)

        renderWithChakra(
            <IndividualCustomerForm onCustomerCreated={onCustomerCreated} />
        )

        await user.type(screen.getByLabelText('Nome'), 'Mario')
        await user.type(screen.getByLabelText('Cognome'), 'Rossi')
        await user.type(screen.getByLabelText('Codice Fiscale'), 'RSSMRA80A01H501U')
        await user.type(screen.getByLabelText('Email'), 'mario@example.com')
        await user.type(screen.getByLabelText('Telefono'), '3331234567')
        await user.type(screen.getByLabelText('Indirizzo'), 'Via Roma 1')

        await user.click(screen.getByRole('button', { name: /crea cliente/i }))

        await waitFor(() => {
            expect(createIndividualCustomer).toHaveBeenCalledWith({
                first_name: 'Mario',
                last_name: 'Rossi',
                tax_code: 'RSSMRA80A01H501U',
                email: 'mario@example.com',
                phone: '3331234567',
                address: 'Via Roma 1',
            })
        })

        expect(onCustomerCreated).toHaveBeenCalledWith(createdCustomer)
        expect(await screen.findByText('Cliente creato con successo!')).toBeInTheDocument()

        expect(screen.getByLabelText('Nome')).toHaveValue('')
        expect(screen.getByLabelText('Cognome')).toHaveValue('')
        expect(screen.getByLabelText('Codice Fiscale')).toHaveValue('')
        expect(screen.getByLabelText('Email')).toHaveValue('')
        expect(screen.getByLabelText('Telefono')).toHaveValue('')
        expect(screen.getByLabelText('Indirizzo')).toHaveValue('')
    })

    it('shows the backend error when customer already exists', async () => {
        const user = userEvent.setup()

        vi.mocked(createIndividualCustomer).mockRejectedValue({
            isAxiosError: true,
            response: {
                status: 409,
                data: {
                    detail: 'Un cliente con questi dati esiste già.'
                }
            }
        })

        renderWithChakra(
            <IndividualCustomerForm onCustomerCreated={vi.fn()} />
        )

        await user.type(screen.getByLabelText('Nome'), 'Mario')
        await user.type(screen.getByLabelText('Cognome'), 'Rossi')
        await user.type(screen.getByLabelText('Codice Fiscale'), 'RSSMRA80A01H501U')
        await user.type(screen.getByLabelText('Email'), 'mario@example.com')

        await user.click(screen.getByRole('button', { name: /crea cliente/i }))

        expect(await screen.findByText('Un cliente con questi dati esiste già.')).toBeInTheDocument()
    })

    it('shows a generic error when customer creation fails', async () => {
        const user = userEvent.setup()

        vi.mocked(createIndividualCustomer).mockRejectedValue(
            new Error('Network error')
        )

        renderWithChakra(
            <IndividualCustomerForm onCustomerCreated={vi.fn()} />
        )
        await user.type(screen.getByLabelText('Nome'), 'Mario')
        await user.type(screen.getByLabelText('Cognome'), 'Rossi')
        await user.type(screen.getByLabelText('Codice Fiscale'), 'RSSMRA80A01H501U')
        await user.type(screen.getByLabelText('Email'), 'mario@example.com')
        await user.click(screen.getByRole('button', { name: /crea cliente/i }))

        expect(
            await screen.findByText('Si è verificato un errore imprevisto.')
        ).toBeInTheDocument()
    })
})
