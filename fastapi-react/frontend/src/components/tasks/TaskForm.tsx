import { useEffect, useState, type SubmitEvent } from 'react'
import {
    Button,
    Field,
    Input,
    NativeSelect,
    Textarea,
    VStack,
    HStack,
} from '@chakra-ui/react'
import type {
    Task,
    TaskCreate,
    TaskStatus,
    TaskPriority,
} from '../../services/taskService'
import type { Customer } from '../../services/customerService'
import type { User } from '../../services/userService'

type TaskFormProps = {
    task?: Task | null
    customers: Customer[]
    users: User[]
    currentUser: User | null
    onSubmit: (data: TaskCreate) => Promise<void>
    onCancel: () => void
    loading?: boolean
}

function formatDateForInput(date: string | null): string {
    if (!date) return ''

    const parsedDate = new Date(date)

    const offset = parsedDate.getTimezoneOffset()
    const localDate = new Date(parsedDate.getTime() - offset * 60000)

    return localDate.toISOString().slice(0, 16)
}

function TaskForm({
    task,
    customers,
    users,
    currentUser,
    onSubmit,
    onCancel,
    loading = false,
}: TaskFormProps) {
    const [title, setTitle] = useState('')
    const [description, setDescription] = useState('')
    const [status, setStatus] = useState<TaskStatus>('todo')
    const [priority, setPriority] = useState<TaskPriority>('medium')
    const [dueDate, setDueDate] = useState('')
    const [customerId, setCustomerId] = useState('')
    const [assignedUserId, setAssignedUserId] = useState('')

    useEffect(() => {
        setTitle(task?.title ?? '')
        setDescription(task?.description ?? '')
        setStatus(task?.status ?? 'todo')
        setPriority(task?.priority ?? 'medium')
        setDueDate(formatDateForInput(task?.due_date ?? null))
        setCustomerId(task?.customer_id?.toString() ?? '')
        setAssignedUserId(
            currentUser?.role === 'employee'
                ? currentUser.id.toString()
                : task?.assigned_user_id?.toString() ?? ''
        )
    }, [task, currentUser])

    const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()

        const data: TaskCreate = {
            title: title.trim(),
            description: description.trim() || null,
            status,
            priority,
            due_date: dueDate ? new Date(dueDate).toISOString() : null,
            customer_id: customerId ? Number(customerId) : null,
            assigned_user_id:
                currentUser?.role === 'employee'
                    ? currentUser.id
                    : assignedUserId
                        ? Number(assignedUserId)
                        : null,
        }

        await onSubmit(data)
    }

    return (
        <form onSubmit={handleSubmit}>
            <VStack align="stretch" gap={4}>
                <Field.Root required>
                    <Field.Label>Titolo</Field.Label>
                    <Input
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        placeholder="Inserisci il titolo dell'attività"
                        maxLength={150}
                        required
                    />
                </Field.Root>

                <Field.Root>
                    <Field.Label>Descrizione</Field.Label>
                    <Textarea
                        value={description}
                        onChange={(event) => setDescription(event.target.value)}
                        placeholder="Descrivi l'attività..."
                        rows={4}
                    />
                </Field.Root>
                <Field.Root>
                    <Field.Label>Cliente</Field.Label>
                    <NativeSelect.Root>
                        <NativeSelect.Field
                            value={customerId}
                            onChange={(event) => setCustomerId(event.target.value)}
                        >
                            <option value="">Nessun cliente</option>

                            {customers.map(customer => (
                                <option key={customer.id} value={customer.id}>
                                    {customer.customer_type === 'individual'
                                        ? `${customer.first_name} ${customer.last_name}`
                                        : customer.business_name}
                                </option>
                            ))}
                        </NativeSelect.Field>
                        <NativeSelect.Indicator />
                    </NativeSelect.Root>
                </Field.Root>
                <Field.Root>
                    <Field.Label>Stato</Field.Label>
                    <NativeSelect.Root colorPalette="blue">
                        <NativeSelect.Field
                            value={status}
                            onChange={(event) =>
                                setStatus(event.target.value as TaskStatus)
                            }
                        >
                            <option value="todo">Da fare</option>
                            <option value="in_progress">In corso</option>
                            <option value="completed">Completata</option>
                        </NativeSelect.Field>
                        <NativeSelect.Indicator />
                    </NativeSelect.Root>
                </Field.Root>

                {currentUser?.role === 'admin' && (
                    <Field.Root>
                        <Field.Label>Assegnatario</Field.Label>
                        <NativeSelect.Root>
                            <NativeSelect.Field
                                value={assignedUserId}
                                onChange={(event) => setAssignedUserId(event.target.value)}
                            >
                                <option value="">Non assegnata</option>

                                {users.map(user => (
                                    <option key={user.id} value={user.id}>
                                        {user.email}
                                    </option>
                                ))}
                            </NativeSelect.Field>
                            <NativeSelect.Indicator />
                        </NativeSelect.Root>
                    </Field.Root>
                )}

                <Field.Root>
                    <Field.Label>Priorità</Field.Label>
                    <NativeSelect.Root>
                        <NativeSelect.Field
                            value={priority}
                            onChange={(event) =>
                                setPriority(event.target.value as TaskPriority)
                            }
                        >
                            <option value="low">Bassa</option>
                            <option value="medium">Media</option>
                            <option value="high">Alta</option>
                        </NativeSelect.Field>
                        <NativeSelect.Indicator />
                    </NativeSelect.Root>
                </Field.Root>

                <Field.Root>
                    <Field.Label>Scadenza</Field.Label>
                    <Input
                        type="datetime-local"
                        value={dueDate}
                        onChange={(event) => setDueDate(event.target.value)}
                    />
                </Field.Root>

                <HStack justify="end" gap={3}>
                    <Button
                        type="button"
                        variant="secondary"
                        onClick={onCancel}
                        disabled={loading}
                    >
                        Annulla
                    </Button>

                    <Button
                        type="submit"
                        variant="primary"
                        loading={loading}
                        disabled={!title.trim()}
                    >
                        {task ? 'Salva modifiche' : 'Crea attività'}
                    </Button>
                </HStack>
            </VStack>
        </form>
    )
}

export default TaskForm
