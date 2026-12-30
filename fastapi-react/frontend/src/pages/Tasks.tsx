import { useMemo, useState, useEffect } from 'react'
import {
    Alert,
    Button,
    Dialog,
    Heading,
    Portal,
    Text,
    VStack,
} from '@chakra-ui/react'

import { useTasks } from '../hooks/useTasks'
import type {
    Task,
    TaskCreate,
    TaskPriority,
    TaskStatus,
} from '../services/taskService'

import TaskFilters from '../components/tasks/TaskFilters'
import TaskList from '../components/tasks/TaskList'
import TaskForm from '../components/tasks/TaskForm'
import TaskDetails from '../components/tasks/TaskDetails'
import axios from 'axios'

import { useAuth } from '../context/AuthContext'
import { useCustomers } from '../hooks/useCustomers'
import { getUsers } from '../services/userService'
import type { User } from '../services/userService'

function Tasks() {
    const {
        tasks,
        loading,
        error,
        addTask,
        editTask,
        removeTask,
    } = useTasks()
    const { user } = useAuth()

    const {
        customers,
        customersError,
        customersLoaded,
    } = useCustomers()

    const [users, setUsers] = useState<User[]>([])
    const [usersLoaded, setUsersLoaded] = useState(false)
    const [usersError, setUsersError] = useState(false)
    const availableUsers = user
        ? [
            ...users.filter(existingUser => existingUser.id !== user.id),
            user,
        ]
        : users

    useEffect(() => {
        if (user?.role !== 'admin') {
            setUsersLoaded(true)
            return
        }

        async function loadUsers() {
            try {
                const data = await getUsers()
                setUsers(data)
            } catch (error) {
                console.error('Errore nel recupero utenti:', error)
                setUsersError(true)
            } finally {
                setUsersLoaded(true)
            }
        }

        loadUsers()
    }, [user?.role])

    const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all')
    const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all')

    const [selectedTask, setSelectedTask] = useState<Task | null>(null)
    const [formTask, setFormTask] = useState<Task | null>(null)

    const [isDetailsOpen, setIsDetailsOpen] = useState(false)
    const [isFormOpen, setIsFormOpen] = useState(false)

    const [actionError, setActionError] = useState<string | null>(null)
    const [formLoading, setFormLoading] = useState(false)

    const [searchTerm, setSearchTerm] = useState('')

    const filteredTasks = useMemo(() => {
        const normalizedSearch = searchTerm.trim().toLowerCase()

        return tasks.filter((task) => {
            const matchesStatus =
                statusFilter === 'all' || task.status === statusFilter

            const matchesPriority =
                priorityFilter === 'all' || task.priority === priorityFilter

            const matchesSearch =
                task.title.toLowerCase().includes(normalizedSearch) ||
                (task.description?.toLowerCase().includes(normalizedSearch) ?? false)

            return matchesStatus && matchesPriority && matchesSearch
        })
    }, [tasks, statusFilter, priorityFilter, searchTerm])

    const openDetails = (task: Task) => {
        setSelectedTask(task)
        setIsDetailsOpen(true)
    }

    const openCreateForm = () => {
        setFormTask(null)
        setActionError(null)
        setIsFormOpen(true)
    }

    const openEditForm = (task: Task) => {
        setFormTask(task)
        setActionError(null)
        setIsDetailsOpen(false)
        setIsFormOpen(true)
    }

    const handleFormSubmit = async (data: TaskCreate) => {
        try {
            setFormLoading(true)
            setActionError(null)

            if (formTask) {
                await editTask(formTask.id, data)
            } else {
                await addTask(data)
            }

            setIsFormOpen(false)
            setFormTask(null)
        } catch (error) {
            setActionError(getApiErrorMessage(error))
        } finally {
            setFormLoading(false)
        }
    }

    const handleDelete = async (task: Task) => {
        try {
            setActionError(null)
            await removeTask(task.id)
            setIsDetailsOpen(false)
            setSelectedTask(null)
        } catch (error) {
            setActionError(getApiErrorMessage(error))
        }
    }

    function getApiErrorMessage(error: unknown): string {
        if (axios.isAxiosError(error)) {
            const detail = error.response?.data?.detail

            if (typeof detail === 'string') {
                return detail
            }

            if (Array.isArray(detail)) {
                return detail
                    .map((item) => item.msg)
                    .join(', ')
            }
        }

        return 'Si è verificato un errore durante il salvataggio.'
    }

    return (
        <VStack align="stretch" gap={6}>
            <Heading size="xl">Attività</Heading>

            {error && (
                <Alert.Root status="error">
                    <Alert.Indicator />
                    <Alert.Description>{error}</Alert.Description>
                </Alert.Root>
            )}

            <Button
                variant="primary"
                alignSelf="start"
                onClick={openCreateForm}
            >
                Nuova attività
            </Button>

            <TaskFilters
                status={statusFilter}
                priority={priorityFilter}
                searchTerm={searchTerm}
                onStatusChange={setStatusFilter}
                onPriorityChange={setPriorityFilter}
                onSearchChange={setSearchTerm}
            />

            {loading ? (
                <Text>Caricamento attività...</Text>
            ) : (
                <TaskList
                    tasks={filteredTasks}
                    onTaskClick={openDetails}
                    hasFilters={
                        statusFilter !== 'all' ||
                        priorityFilter !== 'all' ||
                        searchTerm.trim() !== ''
                    }
                />
            )}

            {/* Dialog dettagli attività */}
            <Dialog.Root
                open={isDetailsOpen}
                onOpenChange={(details) => setIsDetailsOpen(details.open)}
                size="lg"
            >
                <Portal>
                    <Dialog.Backdrop />
                    <Dialog.Positioner>
                        <Dialog.Content>
                            <Dialog.Body padding={6}>
                                {selectedTask && (
                                    <TaskDetails
                                        task={selectedTask}
                                        onEdit={openEditForm}
                                        onDelete={handleDelete}
                                        onClose={() => setIsDetailsOpen(false)}
                                    />
                                )}
                            </Dialog.Body>
                        </Dialog.Content>
                    </Dialog.Positioner>
                </Portal>
            </Dialog.Root>

            {/* Dialog creazione/modifica attività */}
            <Dialog.Root
                open={isFormOpen}
                onOpenChange={(details) => setIsFormOpen(details.open)}
                size="lg"
            >
                <Portal>
                    <Dialog.Backdrop />
                    <Dialog.Positioner>
                        <Dialog.Content>
                            <Dialog.Header>
                                <Dialog.Title>
                                    {formTask ? 'Modifica attività' : 'Nuova attività'}
                                </Dialog.Title>
                            </Dialog.Header>

                            <Dialog.Body padding={6}>
                                {actionError && (
                                    <Alert.Root status="error" mb={4}>
                                        <Alert.Indicator />
                                        <Alert.Description>{actionError}</Alert.Description>
                                    </Alert.Root>
                                )}
                                {(customersError || usersError) && (
                                    <Text color="red.400">
                                        Errore durante il caricamento di clienti o utenti.
                                    </Text>
                                )}
                                {customersLoaded && usersLoaded && (
                                    <TaskForm
                                        task={formTask}
                                        customers={customers}
                                        users={availableUsers}
                                        currentUser={user}
                                        onSubmit={handleFormSubmit}
                                        onCancel={() => setIsFormOpen(false)}
                                        loading={formLoading}
                                    />
                                )}
                            </Dialog.Body>
                        </Dialog.Content>
                    </Dialog.Positioner>
                </Portal>
            </Dialog.Root>
        </VStack>
    )
}

export default Tasks