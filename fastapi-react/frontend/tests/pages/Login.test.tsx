import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi } from 'vitest'
import { renderWithChakra } from '../utils/renderWithChakra'
import Login from '../../src/pages/Login'
import { loginUser } from '../../src/services/authService'
import { useAuth } from '../../src/context/AuthContext'
import type { User } from '../../src/services/userService'

vi.mock('../../src/services/authService', () => ({
    loginUser: vi.fn(),
}))

vi.mock('../../src/context/AuthContext', () => ({
    useAuth: vi.fn(),
}))

const mockLogin = vi.fn()

const mockUser: User = {
    id: 1,
    email: 'admin@test.it',
    organization_id: 1,
    role: 'admin',
}

function renderLogin({
    isAuthenticated = false,
    authLoading = false,
    message,
}: {
    isAuthenticated?: boolean
    authLoading?: boolean
    message?: string
} = {}) {
    vi.mocked(useAuth).mockReturnValue({
        user: null,
        login: mockLogin,
        logout: vi.fn(),
        isAuthenticated,
        loading: authLoading,
    })

    return renderWithChakra(
        <MemoryRouter
            initialEntries={[
                {
                    pathname: '/login',
                    state: message ? { message } : null,
                },
            ]}
        >
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/dashboard" element={<h1>Dashboard</h1>} />
                <Route path="/register" element={<h1>Registrazione</h1>} />
            </Routes>
        </MemoryRouter>
    )
}

describe('Login', () => {
    it('renders login form', () => {
        renderLogin()

        expect(
            screen.getByRole('heading', { name: 'Accedi' })
        ).toBeInTheDocument()

        expect(document.getElementById('email')).toHaveValue('')
        expect(document.getElementById('password')).toHaveValue('')

        expect(
            screen.getByRole('button', { name: 'Accedi' })
        ).toBeInTheDocument()

        expect(screen.getByRole('link', { name: 'Registrati' }))
            .toHaveAttribute('href', '/register')
    })

    it('shows loading while authentication is loading', () => {
        renderLogin({ authLoading: true })

        expect(screen.getByRole('heading', {
            name: 'FastApiPlayground'
        })).toBeInTheDocument()

        expect(screen.getByText('Verifica sessione...')).toBeInTheDocument()

        expect(screen.queryByRole('heading', { name: 'Accedi' }))
            .not.toBeInTheDocument()
    })

    it('redirects authenticated user to dashboard', () => {
        renderLogin({ isAuthenticated: true })

        expect(
            screen.getByRole('heading', { name: 'Dashboard' })
        ).toBeInTheDocument()
    })

    it('shows navigation message', () => {
        renderLogin({ message: 'Password aggiornata con successo.' })

        expect(
            screen.getByText('Password aggiornata con successo.')
        ).toBeInTheDocument()
    })

    it('logs in successfully and navigates to dashboard', async () => {
        const user = userEvent.setup()
        renderLogin()

        vi.mocked(loginUser).mockResolvedValue(mockUser)

        await user.type(screen.getByRole('textbox'), 'admin@test.it')
        await user.type(document.getElementById('password')!, 'Password123!')

        await user.click(screen.getByRole('button', { name: 'Accedi' }))

        await waitFor(() => {
            expect(loginUser).toHaveBeenCalledWith({
                email: 'admin@test.it',
                password: 'Password123!',
            })

            expect(mockLogin).toHaveBeenCalledWith(mockUser)

            expect(
                screen.getByRole('heading', { name: 'Dashboard' })
            ).toBeInTheDocument()
        })
    })

    it('shows error when credentials are incorrect', async () => {
        const user = userEvent.setup()
        renderLogin()

        vi.mocked(loginUser).mockRejectedValue({
            isAxiosError: true,
            response: { status: 401 },
        })

        await user.type(screen.getByRole('textbox'), 'wrong@test.it')
        await user.type(document.getElementById('password')!, 'wrongpassword')
        await user.click(screen.getByRole('button', { name: 'Accedi' }))

        expect(
            await screen.findByText('Email o password non corrette.')
        ).toBeInTheDocument()
    })

    it('shows connection error when server is unreachable', async () => {
        const user = userEvent.setup()
        renderLogin()

        vi.mocked(loginUser).mockRejectedValue({
            isAxiosError: true,
            response: undefined,
        })

        await user.type(screen.getByRole('textbox'), 'admin@test.it')
        await user.type(document.getElementById('password')!, 'Password123!')
        await user.click(screen.getByRole('button', { name: 'Accedi' }))

        expect(
            await screen.findByText(
                'Impossibile raggiungere il server. Controlla la connessione.'
            )
        ).toBeInTheDocument()
    })

    it('shows generic error when server returns an unexpected status', async () => {
        const user = userEvent.setup()
        renderLogin()

        vi.mocked(loginUser).mockRejectedValue({
            isAxiosError: true,
            response: { status: 500 },
        })

        await user.type(screen.getByRole('textbox'), 'admin@test.it')
        await user.type(document.getElementById('password')!, 'Password123!')
        await user.click(screen.getByRole('button', { name: 'Accedi' }))

        expect(
            await screen.findByText('Si è verificato un errore. Riprova.')
        ).toBeInTheDocument()
    })

    it('shows unexpected error for non-Axios errors', async () => {
        const user = userEvent.setup()
        renderLogin()

        vi.mocked(loginUser).mockRejectedValue(new Error('Unexpected error'))

        await user.type(screen.getByRole('textbox'), 'admin@test.it')
        await user.type(document.getElementById('password')!, 'Password123!')
        await user.click(screen.getByRole('button', { name: 'Accedi' }))

        expect(await screen.findByText('Errore imprevisto.')).toBeInTheDocument()
    })


    it('disables submit button while loading', async () => {
        const user = userEvent.setup()
        renderLogin()

        vi.mocked(loginUser).mockReturnValue(new Promise(() => { }))

        await user.type(screen.getByRole('textbox'), 'admin@test.it')
        await user.type(document.getElementById('password')!, 'Password123!')
        await user.click(screen.getByRole('button', { name: 'Accedi' }))

        expect(screen.getByRole('button')).toBeDisabled()
    })
})