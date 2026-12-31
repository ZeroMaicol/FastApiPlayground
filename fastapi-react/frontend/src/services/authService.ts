import api from './api'
import { resetCsrfToken } from './api'

type LoginCredentials = {
  email: string
  password: string
}

type RegisterData = {
  email: string
  password: string
  organization_name: string
}

type User = {
  id: number
  email: string
  organization_id: number
  role: 'admin' | 'employee'
}

export async function loginUser(credentials: LoginCredentials) {
  await api.post('/users/login', credentials)

  const userResponse = await api.get<User>('/users/me')

  return userResponse.data
}

export async function registerUser(data: RegisterData) {
  await api.post('/users/register', data)
}

export async function logoutUser() {
  await api.post('/users/logout')
  resetCsrfToken()
}

export async function getCurrentUser() {
  const response = await api.get<User>('/users/me')
  return response.data
}