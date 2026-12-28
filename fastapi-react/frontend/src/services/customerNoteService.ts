import api from './api'

export type CustomerNote = {
    id: number
    content: string
    customer_id: number
    user_id: number | null
    user: {
        id: number
        email: string
        organization_id: number
        role: string
    } | null
    created_at: string
    updated_at: string
}

export type CustomerNoteCreate = {
    content: string
}

export type CustomerNoteUpdate = {
    content: string
}

export async function getCustomerNotes(customerId: number) {
    const response = await api.get<CustomerNote[]>(`/customers/${customerId}/notes`)
    return response.data
}

export async function createCustomerNote(
    customerId: number,
    data: CustomerNoteCreate
): Promise<CustomerNote> {
    const response = await api.post<CustomerNote>(
        `/customers/${customerId}/notes`,
        data
    )
    return response.data
}

export async function deleteCustomerNote(
    customerId: number,
    noteId: number
): Promise<void> {
    await api.delete(`/customers/${customerId}/notes/${noteId}`)
}

export async function updateCustomerNote(
    customerId: number,
    noteId: number,
    data: CustomerNoteUpdate
): Promise<CustomerNote> {
    const response = await api.put<CustomerNote>(`/customers/${customerId}/notes/${noteId}`, data)
    return response.data
}