import { screen } from '@testing-library/react'
import { renderWithChakra } from '../../utils/renderWithChakra'
import ProfileSection from '../../../src/components/profile/ProfileSection'
import userEvent from '@testing-library/user-event'
function renderProfileSection(
    overrides: Partial<React.ComponentProps<typeof ProfileSection>> = {}
) {
    const props = {
        profileEmail: 'admin@test.it',
        setProfileEmail: vi.fn(),
        profilePassword: '',
        setProfilePassword: vi.fn(),
        profileError: '',
        profileSuccess: '',
        profileLoading: false,
        onUpdateProfile: vi.fn(),
        ...overrides,
    }

    renderWithChakra(<ProfileSection {...props} />)

    return props
}

describe('ProfileSection', () => {
    it('renders profile form', () => {
        renderProfileSection()

        expect(
            screen.getByRole('heading', { name: 'Modifica credenziali' })
        ).toBeInTheDocument()

        expect(document.getElementById('profileEmail')).toHaveValue('admin@test.it')
        expect(document.getElementById('profilePassword')).toHaveValue('')

        expect(
            screen.getByRole('button', { name: 'Aggiorna profilo' })
        ).toBeInTheDocument()
    })

    it('renders current profile values', () => {
        renderProfileSection({
            profileEmail: 'nuova@test.it',
            profilePassword: 'Password123!',
        })

        expect(document.getElementById('profileEmail')).toHaveValue('nuova@test.it')
        expect(document.getElementById('profilePassword')).toHaveValue('Password123!')
    })

    it('calls setProfileEmail when typing', async () => {
        const user = userEvent.setup()
        const props = renderProfileSection()

        const emailInput = document.getElementById('profileEmail')!

        await user.clear(emailInput)
        await user.type(emailInput, 'updated@test.it')

        expect(props.setProfileEmail).toHaveBeenCalled()
    })

    it('calls setProfilePassword when typing', async () => {
        const user = userEvent.setup()
        const props = renderProfileSection()

        const passwordInput = document.getElementById('profilePassword')!

        await user.type(passwordInput, 'Password123!')

        expect(props.setProfilePassword).toHaveBeenCalled()
    })

    it('shows profile error', () => {
        renderProfileSection({
            profileError: 'Email già utilizzata.',
        })

        expect(screen.getByText('Email già utilizzata.')).toBeInTheDocument()
    })

    it('shows profile success', () => {
        renderProfileSection({
            profileSuccess: 'Profilo aggiornato con successo.',
        })

        expect(
            screen.getByText('Profilo aggiornato con successo.')
        ).toBeInTheDocument()
    })

    it('calls onUpdateProfile when submitting the form', async () => {
        const user = userEvent.setup()
        const props = renderProfileSection()

        await user.click(
            screen.getByRole('button', { name: 'Aggiorna profilo' })
        )

        expect(props.onUpdateProfile).toHaveBeenCalled()
    })

    it('disables submit button while loading', () => {
        renderProfileSection({
            profileLoading: true,
        })

        const button = document.querySelector('button[type="submit"]')
        expect(button).toBeDisabled()
    })
})