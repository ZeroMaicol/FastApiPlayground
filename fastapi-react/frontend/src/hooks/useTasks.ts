
import { useCallback, useEffect, useState } from 'react'
import {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  type Task,
  type TaskCreate,
  type TaskUpdate,
} from '../services/taskService'

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadTasks = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const data = await getTasks()
      setTasks(data)
    } catch {
      setError('Errore durante il caricamento delle attività')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadTasks()
  }, [loadTasks])

  const addTask = async (data: TaskCreate) => {
    try {
      setError(null)

      const newTask = await createTask(data)
      setTasks((currentTasks) => [...currentTasks, newTask])

      return newTask
    } catch {
      throw error
    }
  }

  const editTask = async (taskId: number, data: TaskUpdate) => {
    try {
      setError(null)

      const updatedTask = await updateTask(taskId, data)

      setTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === taskId ? updatedTask : task
        )
      )

      return updatedTask
    } catch {
      throw error
    }
  }

  const removeTask = async (taskId: number) => {
    try {
      setError(null)

      await deleteTask(taskId)

      setTasks((currentTasks) =>
        currentTasks.filter((task) => task.id !== taskId)
      )
    } catch {
      throw error
    }
  }

  return {
    tasks,
    loading,
    error,
    loadTasks,
    addTask,
    editTask,
    removeTask,
  }
}
