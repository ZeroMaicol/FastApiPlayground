import api from './api'

type LoginCredentials = {
  email: string
  password: string
}

type TokenResponse = {
  access_token: string
  token_type: string
}

type User = {
  id: number
  email: string
  organization_id: number
  role: 'admin' | 'employee'
}

export async function loginUser(credentials: LoginCredentials) {
  const tokenResponse = await api.post<TokenResponse>(
    '/users/login',
    credentials
  )

  const token = tokenResponse.data.access_token

  const userResponse = await api.get<User>('/users/me', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  return {
    token,
    user: userResponse.data,
  }
}