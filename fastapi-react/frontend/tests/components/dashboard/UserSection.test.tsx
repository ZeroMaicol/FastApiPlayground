
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { renderWithChakra } from '../../utils/renderWithChakra'
import UserSection from '../../../src/components/dashboard/UserSection'
import type { User } from '../../../src/services/userService'
import type { UserSectionProps } from '../../../src/components/dashboard/UserSection'
import type { Customer } from '../../../src/services/customerService'

const users: User[] = [
    {
        id: 1,
        email: 'admin@test.it',
        organization_id: 1,
        role: 'admin',
    },
    {
        id: 2,
        email: 'employee@test.it',
        organization_id: 1,
        role: 'employee',
    },
    {
        id: 3,
        email: 'employee2@test.it',
        organization_id: 1,
        role: 'employee',
    },
]

const assignedCustomers: Customer[] = [
    {
        id: 10,
        customer_type: 'individual',
        first_name: 'Mario',
        last_name: 'Rossi',
        tax_code: 'RSSMRA80A01H501U',
        email: 'mario@test.it',
        phone: '3331234567',
        address: 'Via Roma 10',
        assigned_user_id: 2,
        assigned_user: {
            id: 2,
            email: 'employee@test.it',
            role: 'employee',
        },
    },
    {
        id: 20,
        customer_type: 'business',
        business_name: 'Azienda Test',
        vat_number: '12345678901',
        pec: null,
        sdi_code: null,
        email: 'azienda@test.it',
        phone: '3339876543',
        address: 'Via Milano 20',
        assigned_user_id: 2,
        assigned_user: {
            id: 2,
            email: 'employee@test.it',
            role: 'employee',
        },
    },
]

vi.mock('../../../src/components/customers/CustomerDetails', () => ({
    default: ({ customer }: { customer: Customer }) => (
        <div>Dettagli di {customer.email}</div>
    ),
}))

function renderUserSection(overrides: Partial<UserSectionProps> = {}) {
    const props: UserSectionProps = {
        users,
        customers: [],
        setCustomers: vi.fn(),
        usersError: false,
        usersLoading: false,
        usersLoaded: true,

        employeeEmail: '',
        setEmployeeEmail: vi.fn(),
        employeePassword: '',
        setEmployeePassword: vi.fn(),
        employeeError: '',
        employeeSuccess: '',
        employeeLoading: false,
        onCreateEmployee: vi.fn(),

        editingUserId: null,
        setEditingUserId: vi.fn(),
        editEmployeeEmail: '',
        setEditEmployeeEmail: vi.fn(),
        editEmployeePassword: '',
        setEditEmployeePassword: vi.fn(),
        editEmployeeError: '',
        setEditEmployeeError: vi.fn(),
        editEmployeeSuccess: '',
        setEditEmployeeSuccess: vi.fn(),
        editEmployeeLoading: false,
        onUpdateEmployee: vi.fn(),

        deleteEmployeeError: '',
        deleteEmployeeLoading: null,
        onDeleteEmployee: vi.fn(),

        ...overrides,
    }

    renderWithChakra(<UserSection {...props} />)

    return props
}

describe('UserSection', () => {
    it('renders user statistics', () => {
        renderUserSection()

        const totalCard = screen.getByText('Utenti totali').parentElement
        const adminCard = screen.getByText('Admin').parentElement
        const employeeCard = screen.getByText('Dipendenti').parentElement

        expect(totalCard).toHaveTextContent('3')
        expect(adminCard).toHaveTextContent('1')
        expect(employeeCard).toHaveTextContent('2')
    })

    it('renders registered users in the table', () => {
        renderUserSection()

        expect(screen.getByText('admin@test.it')).toBeInTheDocument()
        expect(screen.getByText('employee@test.it')).toBeInTheDocument()
        expect(screen.getByText('employee2@test.it')).toBeInTheDocument()
    })

    it('shows loading state', () => {
        renderUserSection({
            usersLoading: true,
            usersLoaded: false,
        })

        expect(screen.getByText('Caricamento utenti...')).toBeInTheDocument()
    })

    it('shows loading error', () => {
        renderUserSection({
            usersError: true,
        })

        expect(
            screen.getByText('Impossibile caricare gli utenti.')
        ).toBeInTheDocument()
    })

    it('shows empty message when there are no users', () => {
        renderUserSection({
            users: [],
        })

        expect(
            screen.getByText('Non ci sono utenti da visualizzare.')
        ).toBeInTheDocument()
    })

    it('opens edit dialog and initializes employee fields', async () => {
        const user = userEvent.setup()
        const props = renderUserSection()

        const editButtons = screen.getAllByRole('button', {
            name: 'Modifica',
        })

        await user.click(editButtons[0])

        expect(props.setEditingUserId).toHaveBeenCalledWith(2)
        expect(props.setEditEmployeeEmail).toHaveBeenCalledWith(
            'employee@test.it'
        )
        expect(props.setEditEmployeePassword).toHaveBeenCalledWith('')
        expect(props.setEditEmployeeError).toHaveBeenCalledWith('')
        expect(props.setEditEmployeeSuccess).toHaveBeenCalledWith('')
    })

    it('calls onDeleteEmployee when clicking Elimina', async () => {
        const user = userEvent.setup()
        const props = renderUserSection()

        const deleteButtons = screen.getAllByRole('button', {
            name: 'Elimina',
        })

        await user.click(deleteButtons[0])

        expect(
            screen.getByText('Elimina dipendente')
        ).toBeInTheDocument()

        await user.click(
            screen.getByRole('button', { name: 'Conferma eliminazione' })
        )

        expect(props.onDeleteEmployee).toHaveBeenCalledWith(2)
    })

    it('updates employee email when typing', async () => {
        const user = userEvent.setup()
        const props = renderUserSection()

        const emailInput = screen.getByPlaceholderText('nome@azienda.it')

        await user.type(emailInput, 'nuovo@test.it')

        expect(props.setEmployeeEmail).toHaveBeenLastCalledWith('t')
        expect(props.setEmployeeEmail).toHaveBeenCalledWith('n')
    })

    it('updates employee password when typing', async () => {
        const user = userEvent.setup()
        const props = renderUserSection()

        const passwordInput = screen.getByPlaceholderText(
            'Inserisci una password'
        )

        await user.type(passwordInput, 'Password123!')

        expect(props.setEmployeePassword).toHaveBeenCalled()
    })

    it('shows employee creation error', () => {
        renderUserSection({
            employeeError: 'Email già registrata.',
        })

        expect(screen.getByText('Email già registrata.')).toBeInTheDocument()
    })

    it('shows employee creation success', () => {
        renderUserSection({
            employeeSuccess: 'Dipendente creato con successo.',
        })

        expect(
            screen.getByText('Dipendente creato con successo.')
        ).toBeInTheDocument()
    })

    it('calls onCreateEmployee when submitting the creation form', async () => {
        const user = userEvent.setup()

        const props = renderUserSection({
            employeeEmail: 'nuovo@test.it',
            employeePassword: 'Password123!',
        })

        await user.click(
            screen.getByRole('button', { name: 'Crea dipendente' })
        )

        expect(props.onCreateEmployee).toHaveBeenCalledTimes(1)
    })

    it('calls onUpdateEmployee when submitting the edit form', async () => {
        const user = userEvent.setup()
        const props = renderUserSection({
            editingUserId: 2,
            editEmployeeEmail: 'employee@test.it',
        })

        await user.click(
            screen.getByRole('button', { name: 'Salva modifiche' })
        )

        expect(props.onUpdateEmployee).toHaveBeenCalledTimes(1)
    })

    it('opens assigned customers dialog when clicking employee customer count', async () => {
        const user = userEvent.setup()

        renderUserSection({
            customers: assignedCustomers,
        })

        const employeeRow = screen.getByText('employee@test.it').closest('tr')!

        await user.click(
            within(employeeRow).getByRole('button', { name: '2' })
        )

        expect(
            screen.getByRole('heading', {
                name: 'Clienti assegnati a employee@test.it',
            })
        ).toBeInTheDocument()
    })

    it('renders individual and business assigned customers', async () => {
        const user = userEvent.setup()

        renderUserSection({
            customers: assignedCustomers,
        })

        const employeeRow = screen.getByText('employee@test.it').closest('tr')!

        await user.click(
            within(employeeRow).getByRole('button', { name: '2' })
        )

        expect(screen.getByText('Mario Rossi')).toBeInTheDocument()
        expect(screen.getByText('Azienda Test')).toBeInTheDocument()
        expect(screen.getByText('Persona fisica')).toBeInTheDocument()
        expect(screen.getByText('Azienda')).toBeInTheDocument()
    })

    it('shows empty message when employee has no assigned customers', async () => {
        const user = userEvent.setup()

        renderUserSection()

        const employeeRow = screen.getByText('employee@test.it').closest('tr')!

        await user.click(
            within(employeeRow).getByRole('button', { name: '0' })
        )

        expect(
            screen.getByText('Nessun cliente assegnato.')
        ).toBeInTheDocument()
    })

    it('opens customer details when clicking an assigned customer', async () => {
        const user = userEvent.setup()

        renderUserSection({
            customers: assignedCustomers,
        })

        const employeeRow = screen.getByText('employee@test.it').closest('tr')!

        await user.click(
            within(employeeRow).getByRole('button', { name: '2' })
        )

        await user.click(screen.getByText('Mario Rossi'))

        expect(
            screen.getByRole('heading', { name: 'Dettagli cliente' })
        ).toBeInTheDocument()

        expect(screen.getByText('Dettagli di mario@test.it')).toBeInTheDocument()
    })

    it('closes assigned customers dialog', async () => {
        const user = userEvent.setup()

        renderUserSection({
            customers: assignedCustomers,
        })

        const employeeRow = screen.getByText('employee@test.it').closest('tr')!

        await user.click(
            within(employeeRow).getByRole('button', { name: '2' })
        )

        expect(
            screen.getByRole('heading', {
                name: 'Clienti assegnati a employee@test.it',
            })
        ).toBeInTheDocument()

        await user.click(screen.getByRole('button', { name: 'Chiudi' }))

        expect(
            screen.queryByRole('heading', {
                name: 'Clienti assegnati a employee@test.it',
            })
        ).not.toBeInTheDocument()
    })

    it('renders employee edit dialog with current values', () => {
        renderUserSection({
            editingUserId: 2,
            editEmployeeEmail: 'employee@test.it',
        })

        expect(
            screen.getByRole('heading', { name: 'Modifica dipendente' })
        ).toBeInTheDocument()

        expect(document.getElementById('edit-employee-email')).toHaveValue('employee@test.it')

        expect(
            screen.getByPlaceholderText('Lascia vuoto per non modificarla')
        ).toHaveValue('')
    })

    it('updates employee email when editing', async () => {
        const user = userEvent.setup()
        const props = renderUserSection({
            editingUserId: 2,
            editEmployeeEmail: 'employee@test.it',
        })

        const emailInput = document.getElementById('edit-employee-email')!

        await user.clear(emailInput)
        await user.type(emailInput, 'updated@test.it')

        expect(props.setEditEmployeeEmail).toHaveBeenCalled()
    })

    it('shows employee update error', () => {
        renderUserSection({
            editingUserId: 2,
            editEmployeeError: 'Email già utilizzata.',
        })

        expect(screen.getByText('Email già utilizzata.')).toBeInTheDocument()
    })

    it('shows employee update success', () => {
        renderUserSection({
            editingUserId: 2,
            editEmployeeSuccess: 'Dipendente aggiornato con successo.',
        })

        expect(
            screen.getByText('Dipendente aggiornato con successo.')
        ).toBeInTheDocument()
    })

    it('closes edit dialog when clicking Annulla', async () => {
        const user = userEvent.setup()
        const props = renderUserSection({
            editingUserId: 2,
        })

        await user.click(screen.getByRole('button', { name: 'Annulla' }))

        expect(props.setEditingUserId).toHaveBeenCalledWith(null)
    })

    it('shows loading state when deleting an employee', () => {
        renderUserSection({
            deleteEmployeeLoading: 2,
        })

        expect(
            screen.getByRole('button', { name: /eliminazione/i })
        ).toBeInTheDocument()
    })

    it('shows employee delete error', () => {
        renderUserSection({
            deleteEmployeeError: 'Errore durante l’eliminazione del dipendente.',
        })

        expect(
            screen.getByText('Errore durante l’eliminazione del dipendente.')
        ).toBeInTheDocument()
    })
})
