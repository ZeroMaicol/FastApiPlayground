
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import { renderWithChakra } from '../../utils/renderWithChakra'
import TaskDetails from '../../../src/components/tasks/TaskDetails'
import type { Task } from '../../../src/services/taskService'

const task = {
    id: 1,
    title: 'Chiamare cliente',
    description: 'Verificare preventivo',
    status: 'in_progress',
    priority: 'high',
    due_date: null,
    customer_id: 10,
    assigned_user_id: 2,
    assigned_user: {
        id: 2,
        email: 'employee@test.it',
        role: 'employee',
    },
    customer: {
        id: 10,
        customer_type: 'individual',
        first_name: 'Mario',
        last_name: 'Rossi',
    },
    created_at: '2026-12-30T10:00:00',
    updated_at: '2026-12-30T11:00:00',
} as Task

describe('TaskDetails', () => {
    it('mostra correttamente i dettagli del task', () => {
        renderWithChakra(
            <TaskDetails
                task={task}
                onEdit={vi.fn()}
                onDelete={vi.fn()}
                onClose={vi.fn()}
            />
        )

        expect(screen.getByText('Chiamare cliente')).toBeInTheDocument()
        expect(screen.getByText('Verificare preventivo')).toBeInTheDocument()
        expect(screen.getByText('In corso')).toBeInTheDocument()
        expect(screen.getByText('Priorità: Alta')).toBeInTheDocument()
        expect(screen.getByText('Mario Rossi')).toBeInTheDocument()
        expect(screen.getByText('employee@test.it')).toBeInTheDocument()
        expect(screen.getByText('Nessuna scadenza')).toBeInTheDocument()
    })

    it('richiede conferma prima di eliminare il task', async () => {
        const user = userEvent.setup()
        const onDelete = vi.fn()

        renderWithChakra(
            <TaskDetails
                task={task}
                onEdit={vi.fn()}
                onDelete={onDelete}
                onClose={vi.fn()}
            />
        )

        await user.click(screen.getByRole('button', { name: 'Elimina' }))

        expect(
            screen.getByRole('heading', { name: 'Conferma eliminazione' })
        ).toBeInTheDocument()

        await user.click(
            screen.getByRole('button', { name: 'Annulla' })
        )

        expect(onDelete).not.toHaveBeenCalled()

        await user.click(screen.getByRole('button', { name: 'Elimina' }))

        await user.click(
            screen.getByRole('button', { name: 'Conferma eliminazione' })
        )

        expect(onDelete).toHaveBeenCalledWith(task)
    })
})
