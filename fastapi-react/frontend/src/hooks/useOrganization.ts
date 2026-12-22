import { useEffect, useState } from 'react'
import { getMyOrganization } from '../services/organizationService'
import type { Organization } from '../services/organizationService'
import axios from 'axios'
import { updateMyOrganization } from '../services/organizationService'
import type { OrganizationUpdate } from '../services/organizationService'
import type { SubmitEvent } from 'react'

export function useOrganization() {
    const [organization, setOrganization] = useState<Organization | null>(null)
    const [organizationError, setOrganizationError] = useState(false)
    const [organizationName, setOrganizationName] = useState('')
    const [organizationUpdateError, setOrganizationUpdateError] = useState('')
    const [organizationUpdateSuccess, setOrganizationUpdateSuccess] = useState('')
    const [organizationUpdateLoading, setOrganizationUpdateLoading] = useState(false)
    useEffect(() => {
        async function loadOrganization() {
        try {
            const data = await getMyOrganization()
            setOrganization(data)
            setOrganizationName(data.name)
        } catch (error) {
            console.error('Errore nel recupero organizzazione:', error)
            setOrganizationError(true)
        }
        }
        loadOrganization()
    }, [])

    async function handleUpdateOrganization(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault()
    
        setOrganizationUpdateError('')
        setOrganizationUpdateSuccess('')
    
        if (!organizationName.trim()) {
          setOrganizationUpdateError('Il nome dell’organizzazione è obbligatorio.')
          return
        }
    
        setOrganizationUpdateLoading(true)
    
        try {
          const data: OrganizationUpdate = {
            name: organizationName.trim(),
          }
    
          const updatedOrganization = await updateMyOrganization(data)
    
          setOrganization(updatedOrganization)
          setOrganizationName(updatedOrganization.name)
          setOrganizationUpdateSuccess('Organizzazione aggiornata correttamente.')
        } catch (error: unknown) {
          if (axios.isAxiosError(error)) {
            if (error.response?.status === 422) {
              setOrganizationUpdateError('Il nome inserito non è valido.')
            } else if (!error.response) {
              setOrganizationUpdateError('Impossibile raggiungere il server.')
            } else {
              setOrganizationUpdateError('Errore durante l’aggiornamento dell’organizzazione.')
            }
          } else {
            setOrganizationUpdateError('Errore imprevisto.')
          }
        } finally {
          setOrganizationUpdateLoading(false)
        }
    }

    return {
        organization,
        setOrganization,
        organizationError,
        organizationName,
        setOrganizationName,
        organizationUpdateError,
        setOrganizationUpdateError,
        organizationUpdateSuccess,
        setOrganizationUpdateSuccess,
        organizationUpdateLoading,
        setOrganizationUpdateLoading,
        handleUpdateOrganization
    }
}