import api from './api'

export type Organization = {
  id: number
  name: string
}

export async function getMyOrganization() {
  const response = await api.get<Organization>('/organizations/me')
  return response.data
}

export type OrganizationUpdate = {
  name: string
}

export async function updateMyOrganization(data: OrganizationUpdate) {
  const response = await api.patch<Organization>('/organizations/me', data)
  return response.data
}