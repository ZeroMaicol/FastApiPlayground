import { SegmentGroup, VStack, HStack, Button, Box, Input } from '@chakra-ui/react'
import type { TaskStatus, TaskPriority } from '../../services/taskService'

type TaskFiltersProps = {
    status: TaskStatus | 'all'
    priority: TaskPriority | 'all'
    searchTerm: string
    onStatusChange: (status: TaskStatus | 'all') => void
    onPriorityChange: (priority: TaskPriority | 'all') => void
    onSearchChange: (value: string) => void
}

function TaskFilters({
    status,
    priority,
    searchTerm,
    onStatusChange,
    onPriorityChange,
    onSearchChange
}: TaskFiltersProps) {
    return (
        <VStack align="stretch" gap={4}>
            <SegmentGroup.Root
                value={status}
                onValueChange={(details) =>
                    details.value && onStatusChange(details.value as TaskStatus | 'all')
                }
            >
                <SegmentGroup.Items
                    items={[
                        { label: 'Tutte', value: 'all' },
                        { label: 'Da fare', value: 'todo' },
                        { label: 'In corso', value: 'in_progress' },
                        { label: 'Completate', value: 'completed' },
                    ]}
                />
            </SegmentGroup.Root>

            <SegmentGroup.Root
                value={priority}
                onValueChange={(details) =>
                    details.value && onPriorityChange(details.value as TaskPriority | 'all')
                }
            >
                <SegmentGroup.Items
                    items={[
                        { label: 'Tutte', value: 'all' },
                        { label: 'Bassa', value: 'low' },
                        { label: 'Media', value: 'medium' },
                        { label: 'Alta', value: 'high' },
                    ]}
                />
            </SegmentGroup.Root>
            <Box>
                <HStack maxW="450px">
                    <Input
                        placeholder="Cerca attività..."
                        value={searchTerm}
                        onChange={(event) => onSearchChange(event.target.value)}
                    />

                    {searchTerm && (
                        <Button
                            variant="secondary"
                            onClick={() => onSearchChange('')}
                        >
                            Cancella
                        </Button>
                    )}
                </HStack>
            </Box>
        </VStack>
    )
}

export default TaskFilters