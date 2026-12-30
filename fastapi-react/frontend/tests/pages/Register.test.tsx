import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi } from 'vitest'
import { renderWithChakra } from '../utils/renderWithChakra'
import Register from '../../src/pages/Register'
import { registerUser } from '../../src/services/authService'
import { fireEvent } from '@testing-library/react'

vi.mock('../../src/services/authService', () => ({
    registerUser: vi.fn(),
}))

function renderRegister() {
    return renderWithChakra(
        <MemoryRouter initialEntries={['/register']}>
            <Routes>
                <Route path="/register" element={<Register />} />
                <Route path="/login" element={<h1>Login</h1>} />
            </Routes>
        </MemoryRouter>
    )
}
describe('Register', () => {
    it('renders registration form', () => {
        renderRegister()

        expect(
            screen.getByRole('heading', { name: 'Crea il tuo account' })
        ).toBeInTheDocument()

        expect(document.getElementById('email')).toHaveValue('')
        expect(document.getElementById('password')).toHaveValue('')
        expect(document.getElementById('confirmPassword')).toHaveValue('')
        expect(document.getElementById('organizationName')).toHaveValue('')

        expect(
            screen.getByRole('button', { name: 'Registrati' })
        ).toBeInTheDocument()

        expect(screen.getByRole('link', { name: 'Accedi' }))
            .toHaveAttribute('href', '/login')
    })

    it('shows password requirements', () => {
        renderRegister()

        expect(
            screen.getByText('Deve contenere tra 8 e 128 caratteri.')
        ).toBeInTheDocument()
    })

    it('updates form fields when typing', async () => {
        const user = userEvent.setup()
        renderRegister()

        await user.type(document.getElementById('email')!, 'admin@test.it')
        await user.type(document.getElementById('password')!, 'Password123!')
        await user.type(document.getElementById('confirmPassword')!, 'Password123!')
        await user.type(document.getElementById('organizationName')!, 'Azienda Test')

        expect(document.getElementById('email')).toHaveValue('admin@test.it')
        expect(document.getElementById('password')).toHaveValue('Password123!')
        expect(document.getElementById('confirmPassword')).toHaveValue('Password123!')
        expect(document.getElementById('organizationName')).toHaveValue('Azienda Test')
    })

    it('shows error when passwords do not match', async () => {
        const user = userEvent.setup()
        renderRegister()

        await user.type(document.getElementById('email')!, 'admin@test.it')
        await user.type(document.getElementById('password')!, 'Password123!')
        await user.type(document.getElementById('confirmPassword')!, 'Different123!')
        await user.type(document.getElementById('organizationName')!, 'Azienda Test')

        await user.click(screen.getByRole('button', { name: 'Registrati' }))

        expect(
            screen.getByText('La password di conferma non corrisponde a quella inserita')
        ).toBeInTheDocument()

        expect(registerUser).not.toHaveBeenCalled()
    })

    it('shows error when password is shorter than 8 characters', async () => {
        const user = userEvent.setup()
        renderRegister()

        await user.type(document.getElementById('email')!, 'admin@test.it')
        await user.type(document.getElementById('password')!, 'Pass123')
        await user.type(document.getElementById('confirmPassword')!, 'Pass123')
        await user.type(document.getElementById('organizationName')!, 'Azienda Test')

        await user.click(screen.getByRole('button', { name: 'Registrati' }))

        expect(
            screen.getByText('La password deve contenere tra 8 e 128 caratteri.')
        ).toBeInTheDocument()

        expect(registerUser).not.toHaveBeenCalled()
    })

    it('shows error when password exceeds 128 characters', async () => {
        const user = userEvent.setup()
        renderRegister()

        await user.type(document.getElementById('email')!, 'admin@test.it')
        fireEvent.change(document.getElementById('password')!, {
            target: { value: 'A'.repeat(129) },
        })
        fireEvent.change(document.getElementById('confirmPassword')!, {
            target: { value: 'A'.repeat(129) },
        })
        await user.type(document.getElementById('organizationName')!, 'Azienda Test')

        await user.click(screen.getByRole('button', { name: 'Registrati' }))

        expect(
            screen.getByText('La password deve contenere tra 8 e 128 caratteri.')
        ).toBeInTheDocument()

        expect(registerUser).not.toHaveBeenCalled()
    })

    it('registers successfully and navigates to login', async () => {
        const user = userEvent.setup()
        renderRegister()

        vi.mocked(registerUser).mockResolvedValue(undefined)

        fireEvent.change(document.getElementById('email')!, {
            target: { value: 'admin@test.it' },
        })

        fireEvent.change(document.getElementById('password')!, {
            target: { value: 'Password123!' },
        })

        fireEvent.change(document.getElementById('confirmPassword')!, {
            target: { value: 'Password123!' },
        })

        fireEvent.change(document.getElementById('organizationName')!, {
            target: { value: 'Azienda Test' },
        })

        await user.click(screen.getByRole('button', { name: 'Registrati' }))

        await waitFor(() => {
            expect(registerUser).toHaveBeenCalledWith({
                email: 'admin@test.it',
                password: 'Password123!',
                organization_name: 'Azienda Test',
            })

            expect(screen.getByRole('heading', { name: 'Login' }))
                .toBeInTheDocument()
        })
    })

    it('shows error when email is already registered', async () => {
        const user = userEvent.setup()
        renderRegister()

        vi.mocked(registerUser).mockRejectedValue({
            isAxiosError: true,
            response: { status: 409 },
        })

        await user.type(document.getElementById('email')!, 'admin@test.it')
        await user.type(document.getElementById('password')!, 'Password123!')
        await user.type(document.getElementById('confirmPassword')!, 'Password123!')
        await user.type(document.getElementById('organizationName')!, 'Azienda Test')

        await user.click(screen.getByRole('button', { name: 'Registrati' }))

        expect(
            await screen.findByText('Questa email è già registrata.')
        ).toBeInTheDocument()
    })

    it('shows validation error for invalid email', async () => {
        const user = userEvent.setup()
        renderRegister()

        vi.mocked(registerUser).mockRejectedValue({
            isAxiosError: true,
            response: {
                status: 422,
                data: {
                    detail: [
                        {
                            loc: ['body', 'email'],
                            msg: 'value is not a valid email address',
                        },
                    ],
                },
            },
        })

        await user.type(document.getElementById('email')!, 'admin@test.it')
        await user.type(document.getElementById('password')!, 'Password123!')
        await user.type(document.getElementById('confirmPassword')!, 'Password123!')
        await user.type(document.getElementById('organizationName')!, 'Azienda Test')

        await user.click(screen.getByRole('button', { name: 'Registrati' }))

        expect(
            await screen.findByText('Inserisci un indirizzo email valido.')
        ).toBeInTheDocument()
    })

    it('shows generic error when server returns an unexpected status', async () => {
        const user = userEvent.setup()
        renderRegister()

        vi.mocked(registerUser).mockRejectedValue({
            isAxiosError: true,
            response: { status: 500 },
        })

        await user.type(document.getElementById('email')!, 'admin@test.it')
        await user.type(document.getElementById('password')!, 'Password123!')
        await user.type(document.getElementById('confirmPassword')!, 'Password123!')
        await user.type(document.getElementById('organizationName')!, 'Azienda Test')

        await user.click(screen.getByRole('button', { name: 'Registrati' }))

        expect(
            await screen.findByText('Errore durante la registrazione. Riprova.')
        ).toBeInTheDocument()
    })

    it('shows unexpected error for non-Axios errors', async () => {
        const user = userEvent.setup()
        renderRegister()

        vi.mocked(registerUser).mockRejectedValue(new Error('Unexpected error'))

        await user.type(document.getElementById('email')!, 'admin@test.it')
        await user.type(document.getElementById('password')!, 'Password123!')
        await user.type(document.getElementById('confirmPassword')!, 'Password123!')
        await user.type(document.getElementById('organizationName')!, 'Azienda Test')

        await user.click(screen.getByRole('button', { name: 'Registrati' }))

        expect(
            await screen.findByText('Errore imprevisto.')
        ).toBeInTheDocument()
    })

    it('disables submit button while loading', async () => {
        const user = userEvent.setup()
        renderRegister()

        vi.mocked(registerUser).mockReturnValue(new Promise(() => { }))

        await user.type(document.getElementById('email')!, 'admin@test.it')
        await user.type(document.getElementById('password')!, 'Password123!')
        await user.type(document.getElementById('confirmPassword')!, 'Password123!')
        await user.type(document.getElementById('organizationName')!, 'Azienda Test')

        await user.click(screen.getByRole('button', { name: 'Registrati' }))

        expect(screen.getByRole('button')).toBeDisabled()
    })
})