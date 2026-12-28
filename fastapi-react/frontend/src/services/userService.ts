import api from './api'

export type User = {
  id: number
  email: string
  organization_id: number
  role: 'admin' | 'employee'
}

export async function getUsers() {
  const response = await api.get<User[]>('/users/')
  return response.data
}

export type UserProfileUpdate = {
  email?: string
  password?: string
}

export async function updateMyProfile(data: UserProfileUpdate) {
  const response = await api.patch<User>('/users/me', data)
  return response.data
}

export type EmployeeCreate = {
  email: string
  password: string
}

export async function createEmployee(data: EmployeeCreate) {
  const response = await api.post('/users/employees', data)
  return response.data
}

export type EmployeeUpdate = {
  email?: string
  password?: string
}

export async function updateEmployee(userId: number, data: EmployeeUpdate) {
  const response = await api.patch(`/users/${userId}`, data)
  return response.data
}

export async function deleteEmployee(userId: number) {
  const response = await api.delete(`/users/${userId}`)
  return response.data
}