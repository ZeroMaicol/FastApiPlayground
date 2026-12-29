
import { describe, it, expect, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithChakra } from '../../utils/renderWithChakra'
import CustomerNotesDialog from '../../../src/components/customers/CustomerNotesDialog'

const mockCustomerNotes = vi.fn()

vi.mock('../../../src/components/customers/CustomerNotes', () => ({
    default: (props: Record<string, unknown>) => {
        mockCustomerNotes(props)
        return <div>Customer Notes Content</div>
    },
}))

describe('CustomerNotesDialog', () => {
    const defaultProps = {
        customerId: 1,
        userId: 2,
        userRole: 'employee',
        assignedUserId: 2,
        open: true,
        onClose: vi.fn(),
    }

    it('renders the dialog when open', () => {
        renderWithChakra(
            <CustomerNotesDialog {...defaultProps} />
        )

        expect(screen.getByText('Note e attività')).toBeInTheDocument()
        expect(screen.getByText('Customer Notes Content')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Chiudi' })).toBeInTheDocument()
    })

    it('does not render the dialog when closed', () => {
        renderWithChakra(
            <CustomerNotesDialog {...defaultProps} open={false} />
        )

        expect(screen.queryByText('Customer Notes Content')).not.toBeInTheDocument()
    })

    it('passes the correct props to CustomerNotes', () => {
        renderWithChakra(
            <CustomerNotesDialog {...defaultProps} />
        )

        expect(mockCustomerNotes).toHaveBeenCalledWith(
            expect.objectContaining({
                customerId: 1,
                userId: 2,
                userRole: 'employee',
                assignedUserId: 2,
            })
        )
    })

    it('calls onClose when clicking the close button', async () => {
        const user = userEvent.setup()
        const onClose = vi.fn()

        renderWithChakra(
            <CustomerNotesDialog
                {...defaultProps}
                onClose={onClose}
            />
        )

        await user.click(screen.getByRole('button', { name: 'Chiudi' }))

        expect(onClose).toHaveBeenCalledOnce()
    })
})
