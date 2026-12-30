
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import { renderWithChakra } from '../../utils/renderWithChakra'
import TaskForm from '../../../src/components/tasks/TaskForm'
import type { Task } from '../../../src/services/taskService'
import type { User } from '../../../src/services/userService'
import type { Customer } from '../../../src/services/customerService'

const admin: User = {
    id: 1,
    email: 'admin@test.it',
    organization_id: 1,
    role: 'admin',
}

const employee: User = {
    id: 2,
    email: 'employee@test.it',
    organization_id: 1,
    role: 'employee',
}

const users = [admin, employee]

const customers = [
    {
        id: 10,
        customer_type: 'individual',
        first_name: 'Mario',
        last_name: 'Rossi',
        email: 'mario@test.it',
    },
] as Customer[]

describe('TaskForm', () => {
    it('crea un task con i dati inseriti', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn().mockResolvedValue(undefined)

        renderWithChakra(
            <TaskForm
                customers={customers}
                users={users}
                currentUser={admin}
                onSubmit={onSubmit}
                onCancel={vi.fn()}
            />
        )

        await user.type(
            screen.getByPlaceholderText("Inserisci il titolo dell'attività"),
            '  Chiamare cliente  '
        )

        await user.type(
            screen.getByPlaceholderText("Descrivi l'attività..."),
            '  Verificare preventivo  '
        )

        await user.selectOptions(screen.getByLabelText('Cliente'), '10')
        await user.selectOptions(screen.getByLabelText('Stato'), 'in_progress')
        await user.selectOptions(screen.getByLabelText('Priorità'), 'high')
        await user.selectOptions(screen.getByLabelText('Assegnatario'), '2')

        await user.click(screen.getByRole('button', { name: 'Crea attività' }))

        expect(onSubmit).toHaveBeenCalledWith({
            title: 'Chiamare cliente',
            description: 'Verificare preventivo',
            status: 'in_progress',
            priority: 'high',
            due_date: null,
            customer_id: 10,
            assigned_user_id: 2,
        })
    })

    it('precompila i campi quando si modifica un task', () => {
        const task = {
            id: 1,
            title: 'Chiamare cliente',
            description: 'Verificare preventivo',
            status: 'completed',
            priority: 'high',
            due_date: null,
            customer_id: 10,
            assigned_user_id: 2,
        } as Task

        renderWithChakra(
            <TaskForm
                task={task}
                customers={customers}
                users={users}
                currentUser={admin}
                onSubmit={vi.fn().mockResolvedValue(undefined)}
                onCancel={vi.fn()}
            />
        )

        expect(
            screen.getByPlaceholderText("Inserisci il titolo dell'attività")
        ).toHaveValue('Chiamare cliente')

        expect(
            screen.getByPlaceholderText("Descrivi l'attività...")
        ).toHaveValue('Verificare preventivo')

        expect(screen.getByLabelText('Stato')).toHaveValue('completed')
        expect(screen.getByLabelText('Priorità')).toHaveValue('high')
        expect(screen.getByLabelText('Cliente')).toHaveValue('10')
        expect(screen.getByLabelText('Assegnatario')).toHaveValue('2')

        expect(
            screen.getByRole('button', { name: 'Salva modifiche' })
        ).toBeInTheDocument()
    })

    it('assegna automaticamente il task all’employee corrente', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn().mockResolvedValue(undefined)

        renderWithChakra(
            <TaskForm
                customers={[]}
                users={users}
                currentUser={employee}
                onSubmit={onSubmit}
                onCancel={vi.fn()}
            />
        )

        expect(screen.queryByLabelText('Assegnatario')).not.toBeInTheDocument()

        await user.type(
            screen.getByPlaceholderText("Inserisci il titolo dell'attività"),
            'Attività employee'
        )

        await user.click(screen.getByRole('button', { name: 'Crea attività' }))

        expect(onSubmit).toHaveBeenCalledWith(
            expect.objectContaining({
                title: 'Attività employee',
                assigned_user_id: 2,
            })
        )
    })

    it('impedisce l’invio senza titolo e gestisce Annulla', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()
        const onCancel = vi.fn()

        renderWithChakra(
            <TaskForm
                customers={[]}
                users={[]}
                currentUser={admin}
                onSubmit={onSubmit}
                onCancel={onCancel}
            />
        )

        expect(
            screen.getByRole('button', { name: 'Crea attività' })
        ).toBeDisabled()

        expect(onSubmit).not.toHaveBeenCalled()

        await user.click(screen.getByRole('button', { name: 'Annulla' }))

        expect(onCancel).toHaveBeenCalledOnce()
    })
})
