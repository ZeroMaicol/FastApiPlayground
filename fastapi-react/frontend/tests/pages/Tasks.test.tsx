
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderWithChakra } from '../utils/renderWithChakra'
import Tasks from '../../src/pages/Tasks'
import { useTasks } from '../../src/hooks/useTasks'
import { useCustomers } from '../../src/hooks/useCustomers'
import { useAuth } from '../../src/context/AuthContext'
import type { Task } from '../../src/services/taskService'
import type { User } from '../../src/services/userService'

vi.mock('../../src/hooks/useTasks', () => ({
    useTasks: vi.fn(),
}))

vi.mock('../../src/hooks/useCustomers', () => ({
    useCustomers: vi.fn(),
}))

vi.mock('../../src/context/AuthContext', () => ({
    useAuth: vi.fn(),
}))

vi.mock('../../src/services/userService', async (importOriginal) => {
    const actual = await importOriginal<typeof import('../../src/services/userService')>()
    return {
        ...actual,
        getUsers: vi.fn(),
    }
})

vi.mock('../../src/components/tasks/TaskList', () => ({
    default: ({ tasks }: { tasks: Task[] }) => (
        <div>
            {tasks.map(task => (
                <div key={task.id}>{task.title}</div>
            ))}
        </div>
    ),
}))

const employee: User = {
    id: 2,
    email: 'employee@test.it',
    organization_id: 1,
    role: 'employee',
}

const tasks: Task[] = [
    {
        id: 1,
        title: 'Chiamare Mario',
        organization_id: 1,
        description: 'Verificare preventivo',
        status: 'todo',
        priority: 'medium',
        due_date: null,
        customer_id: null,
        assigned_user_id: 2,
        assigned_user: null,
        customer: null,
        created_at: '2026-12-30T10:00:00',
        updated_at: '2026-12-30T10:00:00',
    },
    {
        id: 2,
        title: 'Inviare preventivo',
        organization_id: 1,
        description: 'Preparare documento',
        status: 'in_progress',
        priority: 'high',
        due_date: null,
        customer_id: null,
        assigned_user_id: 2,
        assigned_user: null,
        customer: null,
        created_at: '2026-12-30T10:00:00',
        updated_at: '2026-12-30T10:00:00',
    },
]

const addTask = vi.fn().mockResolvedValue(undefined)
const editTask = vi.fn()
const removeTask = vi.fn()

function renderTasks() {
    vi.mocked(useTasks).mockReturnValue({
        tasks,
        loading: false,
        error: null,
        loadTasks: vi.fn().mockResolvedValue(undefined),
        addTask,
        editTask,
        removeTask,
    } as ReturnType<typeof useTasks>)

    vi.mocked(useAuth).mockReturnValue({
        user: employee,
        loading: false,
        loginUser: vi.fn(),
        logoutUser: vi.fn(),
        isAuthenticated: true,
        login: vi.fn(),
        logout: vi.fn(),
    } as ReturnType<typeof useAuth>)

    vi.mocked(useCustomers).mockReturnValue({
        customers: [],
        customersError: false,
        customersLoaded: true,
        setCustomers: vi.fn(),
        handleCustomerAssigned: vi.fn()
    } as ReturnType<typeof useCustomers>)

    renderWithChakra(<Tasks />)
}

describe('Tasks', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('mostra le attività caricate', () => {
        renderTasks()

        expect(screen.getByText('Chiamare Mario')).toBeInTheDocument()
        expect(screen.getByText('Inviare preventivo')).toBeInTheDocument()
    })

    it('filtra le attività per stato e ricerca', async () => {
        const user = userEvent.setup()

        renderTasks()

        await user.click(screen.getByText('In corso'))

        expect(screen.queryByText('Chiamare Mario')).not.toBeInTheDocument()
        expect(screen.getByText('Inviare preventivo')).toBeInTheDocument()

        await user.click(screen.getAllByText('Tutte')[0])

        await user.type(
            screen.getByPlaceholderText('Cerca attività...'),
            'Mario'
        )

        expect(screen.getByText('Chiamare Mario')).toBeInTheDocument()
        expect(screen.queryByText('Inviare preventivo')).not.toBeInTheDocument()
    })

    it('apre il form e crea una nuova attività', async () => {
        const user = userEvent.setup()

        renderTasks()

        await user.click(
            screen.getByRole('button', { name: 'Nuova attività' })
        )

        await user.type(
            screen.getByPlaceholderText("Inserisci il titolo dell'attività"),
            'Nuova attività di test'
        )

        await user.click(
            screen.getByRole('button', { name: 'Crea attività' })
        )

        expect(addTask).toHaveBeenCalledWith(
            expect.objectContaining({
                title: 'Nuova attività di test',
                status: 'todo',
                priority: 'medium',
                assigned_user_id: employee.id,
            })
        )
    })
})
