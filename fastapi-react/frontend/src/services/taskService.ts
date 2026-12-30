
import api from './api'

export type TaskStatus = 'todo' | 'in_progress' | 'completed'

export type TaskPriority = 'low' | 'medium' | 'high'

export type Task = {
  id: number
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  due_date: string | null
  organization_id: number
  customer_id: number | null
  customer:
  | {
    id: number
    customer_type: 'individual' | 'business'
    first_name?: string
    last_name?: string
    business_name?: string
    email: string
  }
  | null
  assigned_user_id: number | null
  assigned_user: {
    id: number
    email: string
    role: string
  } | null
  created_at: string
  updated_at: string
}

export type TaskCreate = {
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  due_date: string | null
  customer_id: number | null
  assigned_user_id: number | null
}

export type TaskUpdate = Partial<TaskCreate>

export async function getTasks(): Promise<Task[]> {
  const response = await api.get<Task[]>('/tasks')
  return response.data
}

export async function getTask(taskId: number): Promise<Task> {
  const response = await api.get<Task>(`/tasks/${taskId}`)
  return response.data
}

export async function createTask(data: TaskCreate): Promise<Task> {
  const response = await api.post<Task>('/tasks', data)
  return response.data
}

export async function updateTask(
  taskId: number,
  data: TaskUpdate
): Promise<Task> {
  const response = await api.put<Task>(`/tasks/${taskId}`, data)
  return response.data
}

export async function deleteTask(taskId: number): Promise<void> {
  await api.delete(`/tasks/${taskId}`)
}
