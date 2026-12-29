
import { screen, waitFor } from '@testing-library/react'
import BusinessCustomerForm from '../../../src/components/customers/BusinessCustomerForm'
import userEvent from '@testing-library/user-event'
import { createBusinessCustomer, type BusinessCustomer } from '../../../src/services/customerService'
import { renderWithChakra } from '../../utils/renderWithChakra'

vi.mock('../../../src/services/customerService', () => ({
    createBusinessCustomer: vi.fn(),
}))


describe('BusinessCustomerForm', () => {
    it('renders all form fields', () => {
        renderWithChakra(
            <BusinessCustomerForm onCustomerCreated={vi.fn()} />
        )

        expect(screen.getByText('Ragione sociale')).toBeInTheDocument()
        expect(screen.getByText('Partita IVA')).toBeInTheDocument()
        expect(screen.getByText('PEC')).toBeInTheDocument()
        expect(screen.getByText('Codice SDI')).toBeInTheDocument()
        expect(screen.getByText('Email')).toBeInTheDocument()
        expect(screen.getByText('Telefono')).toBeInTheDocument()
        expect(screen.getByText('Indirizzo')).toBeInTheDocument()

        expect(
            screen.getByRole('button', { name: 'Crea azienda' })
        ).toBeInTheDocument()
    })

    it('creates a business customer successfully', async () => {
        const user = userEvent.setup()
        const onCustomerCreated = vi.fn()

        const createdCustomer = {
            id: 1,
            customer_type: 'business',
            business_name: 'Rossi S.r.l.',
            vat_number: '12345678901',
            pec: null,
            sdi_code: null,
            email: 'info@rossi.it',
            phone: null,
            address: null,
            organization_id: 1,
            assigned_user_id: null,
            assigned_user: null,
        } as BusinessCustomer

        vi.mocked(createBusinessCustomer).mockResolvedValueOnce(createdCustomer)

        renderWithChakra(
            <BusinessCustomerForm onCustomerCreated={onCustomerCreated} />
        )

        await user.type(screen.getByLabelText('Ragione sociale'), 'Rossi S.r.l.')
        await user.type(screen.getByLabelText('Partita IVA'), '12345678901')
        await user.type(screen.getByLabelText('Email'), 'info@rossi.it')

        await user.click(screen.getByRole('button', { name: 'Crea azienda' }))

        await waitFor(() => {
            expect(createBusinessCustomer).toHaveBeenCalledWith({
                business_name: 'Rossi S.r.l.',
                vat_number: '12345678901',
                pec: null,
                sdi_code: null,
                email: 'info@rossi.it',
                phone: null,
                address: null,
            })

            expect(onCustomerCreated).toHaveBeenCalledWith(createdCustomer)
            expect(screen.getByText('Azienda creata con successo!')).toBeInTheDocument()
        })

        expect(screen.getByLabelText('Ragione sociale')).toHaveValue('')
        expect(screen.getByLabelText('Partita IVA')).toHaveValue('')
        expect(screen.getByLabelText('Email')).toHaveValue('')
    })

    it('shows backend error when business customer already exists', async () => {
        const user = userEvent.setup()

        vi.mocked(createBusinessCustomer).mockRejectedValueOnce({
            isAxiosError: true,
            response: {
                status: 409,
                data: {
                    detail: 'Un cliente con questi dati esiste già.',
                },
            },
        })

        renderWithChakra(
            <BusinessCustomerForm onCustomerCreated={vi.fn()} />
        )

        await user.type(screen.getByLabelText('Ragione sociale'), 'Rossi S.r.l.')
        await user.type(screen.getByLabelText('Partita IVA'), '12345678901')
        await user.type(screen.getByLabelText('Email'), 'info@rossi.it')

        await user.click(screen.getByRole('button', { name: 'Crea azienda' }))

        expect(
            await screen.findByText('Un cliente con questi dati esiste già.')
        ).toBeInTheDocument()
    })

    it('shows generic error when business creation fails', async () => {
        const user = userEvent.setup()

        vi.mocked(createBusinessCustomer).mockRejectedValueOnce({
            isAxiosError: true,
            response: {
                status: 500,
                data: {
                    detail: 'Internal Server Error',
                },
            },
        })

        renderWithChakra(
            <BusinessCustomerForm onCustomerCreated={vi.fn()} />
        )

        await user.type(screen.getByLabelText('Ragione sociale'), 'Rossi S.r.l.')
        await user.type(screen.getByLabelText('Partita IVA'), '12345678901')
        await user.type(screen.getByLabelText('Email'), 'info@rossi.it')

        await user.click(screen.getByRole('button', { name: 'Crea azienda' }))

        expect(
            await screen.findByText('Errore durante la creazione dell’azienda.')
        ).toBeInTheDocument()
    })
})
