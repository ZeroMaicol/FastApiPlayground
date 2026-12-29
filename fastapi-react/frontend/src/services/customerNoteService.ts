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

export type RecentCustomerNote = CustomerNote & {
    customer:
    | {
        id: number
        customer_type: 'individual'
        email: string
        phone: string | null
        address: string | null
        first_name: string
        last_name: string
        tax_code: string
        assigned_user_id: number | null
    }
    | {
        id: number
        customer_type: 'business'
        email: string
        phone: string | null
        address: string | null
        business_name: string
        vat_number: string
        pec: string | null
        sdi_code: string | null
        assigned_user_id: number | null
    }
}

export type CustomerNoteCreate = {
    content: string
}

export type CustomerNoteUpdate = {
    content: string
}

export type CustomerNoteStatistics = {
    notes_today: number
    notes_last_7_days: number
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

export async function getRecentCustomerNotes(): Promise<RecentCustomerNote[]> {
    const response = await api.get<RecentCustomerNote[]>('/customer-notes/recent')
    return response.data
}

export async function getCustomerNoteStatistics(): Promise<CustomerNoteStatistics> {
    const response = await api.get<CustomerNoteStatistics>(
        '/customer-notes/statistics'
    )
    return response.data
}