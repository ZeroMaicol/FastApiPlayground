
import { Box, Heading, Text, Badge, VStack } from '@chakra-ui/react'
import type { Task } from '../../services/taskService'

type TaskCardProps = {
  task: Task
  onClick?: (task: Task) => void
}

function TaskCard({ task, onClick }: TaskCardProps) {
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
    <Box
      p={4}
      borderWidth="1px"
      borderRadius="md"
      cursor={onClick ? 'pointer' : 'default'}
      onClick={() => onClick?.(task)}
    >
      <VStack align="stretch" gap={2}>
        <Heading size="lg">{task.title}</Heading>

        <Text fontSize="sm">
          {task.description || 'Nessuna descrizione'}
        </Text>

        <Badge alignSelf="flex-start" colorPalette={
          task.status === 'completed'
            ? 'green'
            : task.status === 'in_progress'
              ? 'blue'
              : 'gray'
        }>
          {statusLabels[task.status]}
        </Badge>

        <Badge alignSelf="flex-start" colorPalette={
          task.priority === 'high'
            ? 'red'
            : task.priority === 'medium'
              ? 'orange'
              : 'green'
        }>
          Priorità: {priorityLabels[task.priority]}
        </Badge>

        <Text fontSize="sm">
          Scadenza: {task.due_date
            ? new Date(task.due_date).toLocaleDateString('it-IT')
            : 'Nessuna scadenza'}
        </Text>

        <Text fontSize="sm">
          Assegnata a: {task.assigned_user?.email ?? 'Non assegnata'}
        </Text>

        <Text fontSize="sm">
          Cliente: {
            !task.customer
              ? 'Nessun cliente'
              : task.customer.customer_type === 'individual'
                ? `${task.customer.first_name} ${task.customer.last_name}`
                : task.customer.business_name
          }
        </Text>
      </VStack>
    </Box>
  )
}

export default TaskCard
