import { useState } from 'react'
import {
    Badge,
    Box,
    Button,
    Dialog,
    Heading,
    HStack,
    Portal,
    Text,
    VStack,
} from '@chakra-ui/react'
import type { Task } from '../../services/taskService'

type TaskDetailsProps = {
    task: Task
    onEdit: (task: Task) => void
    onDelete: (task: Task) => void
    onClose: () => void
}

function TaskDetails({
    task,
    onEdit,
    onDelete,
    onClose,
}: TaskDetailsProps) {
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)

    const statusLabels = {
        todo: 'Da fare',
        in_progress: 'In corso',
        completed: 'Completata',
    }

    const priorityLabels = {
        low: 'Bassa',
        medium: 'Media',
        high: 'Alta',
    }

    return (
        <VStack align="stretch" gap={4}>
            <Heading size="lg">{task.title}</Heading>

            <Box as="dl">
                <Text as="dt" fontWeight="bold">Descrizione</Text>
                <Text as="dd">
                    {task.description || 'Nessuna descrizione'}
                </Text>
            </Box>

            <HStack>
                <Badge>{statusLabels[task.status]}</Badge>
                <Badge>Priorità: {priorityLabels[task.priority]}</Badge>
            </HStack>

            <Box as="dl">
                <Text as="dt" fontWeight="bold">Cliente</Text>
                <Text as="dd">
                    {!task.customer
                        ? 'Nessun cliente associato'
                        : task.customer.customer_type === 'individual'
                            ? `${task.customer.first_name} ${task.customer.last_name}`
                            : task.customer.business_name}
                </Text>
            </Box>

            <Box as="dl">
                <Text as="dt" fontWeight="bold">Assegnatario</Text>
                <Text as="dd">
                    {task.assigned_user?.email ?? 'Non assegnata'}
                </Text>
            </Box>

            <Box as="dl">
                <Text as="dt" fontWeight="bold">Scadenza</Text>
                <Text as="dd">
                    {task.due_date
                        ? new Date(task.due_date).toLocaleString('it-IT')
                        : 'Nessuna scadenza'}
                </Text>
            </Box>

            <Box as="dl">
                <Text as="dt" fontWeight="bold">Creata il</Text>
                <Text as="dd">
                    {new Date(task.created_at).toLocaleString('it-IT')}
                </Text>
            </Box>

            <Box as="dl">
                <Text as="dt" fontWeight="bold">Ultima modifica</Text>
                <Text as="dd">
                    {new Date(task.updated_at).toLocaleString('it-IT')}
                </Text>
            </Box>

            <HStack justify="end" gap={3}>
                <Button variant="secondary" onClick={onClose}>
                    Chiudi
                </Button>

                <Button variant="primary" onClick={() => onEdit(task)}>
                    Modifica
                </Button>

                <Button
                    variant="danger"
                    onClick={() => setIsDeleteDialogOpen(true)}
                >
                    Elimina
                </Button>
            </HStack>

            <Dialog.Root
                role="alertdialog"
                open={isDeleteDialogOpen}
                onOpenChange={(details) => setIsDeleteDialogOpen(details.open)}
                size="sm"
            >
                <Portal>
                    <Dialog.Backdrop />
                    <Dialog.Positioner>
                        <Dialog.Content>
                            <Dialog.Header>
                                <Dialog.Title>
                                    Conferma eliminazione
                                </Dialog.Title>
                            </Dialog.Header>

                            <Dialog.Body>
                                <Text>
                                    Sei sicuro di voler eliminare l'attività
                                    "{task.title}"? Questa operazione non può
                                    essere annullata.
                                </Text>
                            </Dialog.Body>

                            <Dialog.Footer>
                                <Button
                                    variant="secondary"
                                    onClick={() => setIsDeleteDialogOpen(false)}
                                >
                                    Annulla
                                </Button>

                                <Button
                                    variant="danger"
                                    onClick={() => {
                                        setIsDeleteDialogOpen(false)
                                        onDelete(task)
                                    }}
                                >
                                    Conferma eliminazione
                                </Button>
                            </Dialog.Footer>
                        </Dialog.Content>
                    </Dialog.Positioner>
                </Portal>
            </Dialog.Root>
        </VStack>
    )
}

export default TaskDetails