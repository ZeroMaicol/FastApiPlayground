import { useState, useEffect } from 'react'
import type { User } from '../services/userService'
import type { SubmitEvent } from 'react'
import axios from 'axios'
import {
    getUsers,
    createEmployee,
    updateEmployee,
    deleteEmployee,
} from '../services/userService'

import { type Customer, getCustomers } from '../services/customerService'

export function useUser(isAdmin: boolean) {
    const [users, setUsers] = useState<User[]>([])
    const [usersError, setUsersError] = useState(false)
    const [usersLoaded, setUsersLoaded] = useState(false)
    const [customers, setCustomers] = useState<Customer[]>([])

    const [employeeEmail, setEmployeeEmail] = useState('')
    const [employeePassword, setEmployeePassword] = useState('')
    const [employeeError, setEmployeeError] = useState('')
    const [employeeSuccess, setEmployeeSuccess] = useState('')
    const [employeeLoading, setEmployeeLoading] = useState(false)

    const [editingUserId, setEditingUserId] = useState<number | null>(null)
    const [editEmployeeEmail, setEditEmployeeEmail] = useState('')
    const [editEmployeePassword, setEditEmployeePassword] = useState('')
    const [editEmployeeError, setEditEmployeeError] = useState('')
    const [editEmployeeSuccess, setEditEmployeeSuccess] = useState('')
    const [editEmployeeLoading, setEditEmployeeLoading] = useState(false)

    const [deleteEmployeeError, setDeleteEmployeeError] = useState('')
    const [deleteEmployeeLoading, setDeleteEmployeeLoading] = useState<number | null>(null)

    async function refreshUsers() {
        const updatedUsers = await getUsers()
        setUsers(updatedUsers)
    }

    useEffect(() => {
        if (!isAdmin) return
        async function loadUsers() {
            try {
                const [usersData, customersData] = await Promise.all([
                    getUsers(),
                    getCustomers(),
                ])
                setUsers(usersData)
                setCustomers(customersData)
            } catch (error) {
                console.error('Errore nel recupero utenti:', error)
                setUsersError(true)
            } finally {
                setUsersLoaded(true)
            }
        }
        loadUsers()
    }, [isAdmin])

    async function handleCreateEmployee(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault()

        setEmployeeError('')
        setEmployeeSuccess('')
        setEmployeeLoading(true)

        try {
            await createEmployee({
                email: employeeEmail,
                password: employeePassword,
            })
        } catch (error: unknown) {
            if (axios.isAxiosError(error)) {
                if (error.response?.status === 409) {
                    setEmployeeError('Questa email è già registrata.')
                } else if (error.response?.status === 422) {
                    const details = error.response.data.detail

                    setEmployeeError(
                        Array.isArray(details)
                            ? details.map((item) => {
                                if (item.loc.includes('email')) {
                                    return 'Inserisci un indirizzo email valido.'
                                }
                                if (item.loc.includes('password')) {
                                    return 'La password deve contenere tra 8 e 128 caratteri.'
                                }
                                return 'Dati non validi.'
                            }).join(' ')
                            : 'Dati non validi.'
                    )
                } else if (!error.response) {
                    setEmployeeError('Impossibile raggiungere il server. Controlla la connessione.')
                } else {
                    setEmployeeError('Errore durante la creazione del dipendente.')
                }
            } else {
                setEmployeeError('Errore imprevisto.')
            }
            setEmployeeLoading(false)
            return
        }

        setEmployeeEmail('')
        setEmployeePassword('')
        setEmployeeSuccess('Dipendente creato correttamente.')

        try {
            await refreshUsers()
        } catch {
            setEmployeeError(
                'Dipendente creato, ma impossibile aggiornare la lista degli utenti.'
            )
        } finally {
            setEmployeeLoading(false)
        }
    }

    async function handleUpdateEmployee(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault()

        if (editingUserId === null) return

        setEditEmployeeError('')
        setEditEmployeeSuccess('')
        setEditEmployeeLoading(true)

        const data = {
            email: editEmployeeEmail,
            ...(editEmployeePassword && { password: editEmployeePassword }),
        }

        try {
            await updateEmployee(editingUserId, data)

            setEditEmployeeSuccess('Dipendente aggiornato correttamente.')
            setEditEmployeePassword('')

            await refreshUsers()

            setEditingUserId(null)
        } catch (error: unknown) {
            if (axios.isAxiosError(error)) {
                if (error.response?.status === 409) {
                    setEditEmployeeError('Questa email è già utilizzata.')
                } else if (error.response?.status === 422) {
                    setEditEmployeeError('Email o password non valide.')
                } else if (!error.response) {
                    setEditEmployeeError('Impossibile raggiungere il server.')
                } else {
                    setEditEmployeeError('Errore durante l’aggiornamento del dipendente.')
                }
            } else {
                setEditEmployeeError('Errore imprevisto.')
            }
        } finally {
            setEditEmployeeLoading(false)
        }
    }

    async function handleDeleteEmployee(userId: number) {
        const confirmed = window.confirm(
            'Sei sicuro di voler eliminare questo dipendente?'
        )

        if (!confirmed) return

        setDeleteEmployeeError('')
        setDeleteEmployeeLoading(userId)

        try {
            await deleteEmployee(userId)

            await refreshUsers()
        } catch {
            setDeleteEmployeeError(
                'Errore durante l’eliminazione del dipendente.'
            )
        } finally {
            setDeleteEmployeeLoading(null)
        }
    }

    return {
        users,
        setUsers,
        customers,
        setCustomers,
        usersError,
        setUsersError,
        usersLoaded,
        setUsersLoaded,
        employeeEmail,
        setEmployeeEmail,
        employeePassword,
        setEmployeePassword,
        employeeError,
        setEmployeeError,
        employeeSuccess,
        setEmployeeSuccess,
        employeeLoading,
        setEmployeeLoading,
        editingUserId,
        setEditingUserId,
        editEmployeeEmail,
        setEditEmployeeEmail,
        editEmployeePassword,
        setEditEmployeePassword,
        editEmployeeError,
        setEditEmployeeError,
        editEmployeeSuccess,
        setEditEmployeeSuccess,
        editEmployeeLoading,
        setEditEmployeeLoading,
        deleteEmployeeError,
        setDeleteEmployeeError,
        deleteEmployeeLoading,
        setDeleteEmployeeLoading,
        handleCreateEmployee,
        handleUpdateEmployee,
        handleDeleteEmployee,
    }
}