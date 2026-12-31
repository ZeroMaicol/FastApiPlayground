import api from './api'

export interface CustomerStats {
    total: number
}

export interface TaskPriorityStats {
    low: number
    medium: number
    high: number
}

export interface TaskStats {
    total: number
    todo: number
    in_progress: number
    completed: number
    overdue: number
    due_soon: number
    by_priority: TaskPriorityStats
}

export interface DashboardSummary {
    customers: CustomerStats
    tasks: TaskStats
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
    const response = await api.get<DashboardSummary>('/dashboard/summary')
    return response.data
}