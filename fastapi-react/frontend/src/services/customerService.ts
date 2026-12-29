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

export type IndividualCustomerCreate = {
    first_name: string
    last_name: string
    tax_code: string
    email: string
    phone: string | null
    address: string | null
}

export async function createIndividualCustomer(data: IndividualCustomerCreate) {
    const response = await api.post('/customers/individual', data)
    return response.data
}

export type BusinessCustomerCreate = {
    email: string
    phone: string | null
    address: string | null
    business_name: string
    vat_number: string
    pec: string | null
    sdi_code: string | null
}

export async function createBusinessCustomer(data: BusinessCustomerCreate) {
    const response = await api.post('/customers/business', data)
    return response.data
}

export type IndividualCustomerUpdate = {
    customer_type: 'individual'
    first_name: string
    last_name: string
    tax_code: string
    email: string
    phone: string | null
    address: string | null
}

export async function updateIndividualCustomer(customerId: number, data: IndividualCustomerCreate) {
    const response = await api.put(`/customers/${customerId}`, data)
    return response.data
}

export type BusinessCustomerUpdate = {
    customer_type: 'business'
    business_name: string
    vat_number: string
    pec: string | null
    sdi_code: string | null
    email: string
    phone: string | null
    address: string | null
}

export async function updateBusinessCustomer(customerId: number, data: BusinessCustomerCreate) {
    const response = await api.put(`/customers/${customerId}`, data)
    return response.data
}

export async function assignCustomer(
    customerId: number,
    userId: number | null
): Promise<Customer> {
    const response = await api.patch<Customer>(
        `/customers/${customerId}/assign`,
        { user_id: userId }
    )
    return response.data
}

export async function deleteCustomer(customerId: number): Promise<void> {
    await api.delete(`/customers/${customerId}`)
}