import api from './api'

export type AssignedUser = {
  id: number
  email: string
  role: string
}

export type CustomerBase = {
  id: number
  email: string
  phone: string | null
  address: string | null
  assigned_user_id: number | null
  assigned_user: AssignedUser | null
  customer_type: 'individual' | 'business'
}

export type IndividualCustomer = CustomerBase & {
  customer_type: 'individual'
  first_name: string
  last_name: string
  tax_code: string
}

export type BusinessCustomer = CustomerBase & {
  customer_type: 'business'
  business_name: string
  vat_number: string
  pec: string | null
  sdi_code: string | null
}

export type Customer = IndividualCustomer | BusinessCustomer

export async function getCustomers() {
  const response = await api.get<Customer[]>('/customers/')
  return response.data
}