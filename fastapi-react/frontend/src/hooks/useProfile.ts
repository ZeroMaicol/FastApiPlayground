import { useState } from 'react'

import type { SubmitEvent } from 'react'
import axios from 'axios'
import { updateMyProfile } from '../services/userService'
import type { UserProfileUpdate, User } from '../services/userService'

type UseProfileProps = {
  login: (user: User) => void
  handleLogout: (message?: string) => Promise<void>
  refreshUsers: () => Promise<void>
}
export function useProfile({
  login,
  handleLogout,
  refreshUsers,
}: UseProfileProps, initialEmail: string) {
  const [profileEmail, setProfileEmail] = useState(initialEmail)
  const [profilePassword, setProfilePassword] = useState('')
  const [profileError, setProfileError] = useState('')
  const [profileSuccess, setProfileSuccess] = useState('')
  const [profileLoading, setProfileLoading] = useState(false)
  async function handleUpdateProfile(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    setProfileError('')
    setProfileSuccess('')

    if (!profileEmail.trim()) {
      setProfileError('L’email è obbligatoria.')
      return
    }

    if (
      profilePassword &&
      (profilePassword.length < 8 || profilePassword.length > 128)
    ) {
      setProfileError('La password deve contenere tra 8 e 128 caratteri.')
      return
    }

    setProfileLoading(true)

    try {
      const data: UserProfileUpdate = {
        email: profileEmail,
      }

      if (profilePassword) {
        data.password = profilePassword
      }
      const updatedUser = await updateMyProfile(data)
      if (profilePassword) {
        await handleLogout('Password aggiornata. Effettua nuovamente il login.')
        return
      }
      login(updatedUser)
      if (updatedUser.role === 'admin') {
        await refreshUsers()
      }
      setProfilePassword('')
      setProfileSuccess('Profilo aggiornato correttamente.')
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 409) {
          setProfileError('Questa email è già utilizzata.')
        } else if (error.response?.status === 422) {
          setProfileError('Email o password non valide.')
        } else if (!error.response) {
          setProfileError('Impossibile raggiungere il server.')
        } else {
          setProfileError('Errore durante l’aggiornamento del profilo.')
        }
      } else {
        setProfileError('Errore imprevisto.')
      }
    } finally {
      setProfileLoading(false)
    }
  }
  return {
    profileEmail,
    setProfileEmail,
    profilePassword,
    setProfilePassword,
    profileError,
    setProfileError,
    profileSuccess,
    setProfileSuccess,
    profileLoading,
    setProfileLoading,
    handleUpdateProfile
  }
}

