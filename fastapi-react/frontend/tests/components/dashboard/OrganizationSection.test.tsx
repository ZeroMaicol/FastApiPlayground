import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { renderWithChakra } from '../../utils/renderWithChakra'
import OrganizationSection from '../../../src/components/dashboard/OrganizationSection'
import type { Organization } from '../../../src/services/organizationService'
import { useState } from 'react'

const organization: Organization = {
    id: 1,
    name: 'Organizzazione Test',
}

function renderOrganizationSection(isAdmin = true) {
    const props = {
        organization,
        organizationName: 'Organizzazione Test',
        setOrganizationName: vi.fn(),
        organizationUpdateError: '',
        organizationUpdateSuccess: '',
        organizationUpdateLoading: false,
        onUpdateOrganization: vi.fn(),
        isAdmin,
    }

    renderWithChakra(
        <OrganizationSection {...props} />
    )

    return props
}

describe('OrganizationSection', () => {
    it('renders organization information', () => {
        renderOrganizationSection()

        expect(
            screen.getByRole('heading', { name: 'La tua organizzazione' })
        ).toBeInTheDocument()

        expect(screen.getByText('Organizzazione Test')).toBeInTheDocument()
        expect(screen.getByText('1')).toBeInTheDocument()
    })

    it('shows the edit form for admin', () => {
        renderOrganizationSection(true)

        expect(
            screen.getByRole('heading', { name: 'Modifica organizzazione' })
        ).toBeInTheDocument()

        expect(
            screen.getByRole('button', { name: 'Salva modifiche' })
        ).toBeInTheDocument()
    })

    it('hides the edit form for employee', () => {
        renderOrganizationSection(false)

        expect(
            screen.queryByRole('heading', { name: 'Modifica organizzazione' })
        ).not.toBeInTheDocument()

        expect(
            screen.queryByRole('button', { name: 'Salva modifiche' })
        ).not.toBeInTheDocument()
    })

    it('updates organization name when typing', async () => {
        const user = userEvent.setup()
        const setOrganizationName = vi.fn()

        function TestWrapper() {
            const [name, setName] = useState('Organizzazione Test')

            return (
                <OrganizationSection
                    organization={organization}
                    organizationName={name}
                    setOrganizationName={(newName) => {
                        setName(newName)
                        setOrganizationName(newName)
                    }}
                    organizationUpdateError=""
                    organizationUpdateSuccess=""
                    organizationUpdateLoading={false}
                    onUpdateOrganization={vi.fn()}
                    isAdmin={true}
                />
            )
        }

        renderWithChakra(<TestWrapper />)

        const input = screen.getByRole('textbox')

        await user.clear(input)
        await user.type(input, 'Nuova organizzazione')

        expect(setOrganizationName).toHaveBeenLastCalledWith(
            'Nuova organizzazione'
        )
    })

    it('calls onUpdateOrganization when submitting the form', async () => {
        const user = userEvent.setup()
        const props = renderOrganizationSection()

        await user.click(
            screen.getByRole('button', { name: 'Salva modifiche' })
        )

        expect(props.onUpdateOrganization).toHaveBeenCalledTimes(1)
    })
})