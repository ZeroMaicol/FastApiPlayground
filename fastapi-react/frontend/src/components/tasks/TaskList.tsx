
import { Text, VStack } from '@chakra-ui/react'
import type { Task } from '../../services/taskService'
import TaskCard from './TaskCard'

type TaskListProps = {
  tasks: Task[]
  onTaskClick: (task: Task) => void
  hasFilters?: boolean
}

function TaskList({ tasks, onTaskClick, hasFilters }: TaskListProps) {
  if (tasks.length === 0) {
    return (
      <Text color="fg.muted">
        {hasFilters
          ? 'Nessuna attività corrisponde ai filtri selezionati.'
          : 'Non ci sono ancora attività.'}
      </Text>
    )
  }

  return (
    <VStack align="stretch" gap={4}>
      {tasks.map((task) => (
        <TaskCard
          key={task.id}
          task={task}
          onClick={onTaskClick}
        />
      ))}
    </VStack>
  )
}

export default TaskList
