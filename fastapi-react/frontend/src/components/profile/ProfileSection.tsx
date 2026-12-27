import type { SubmitEvent } from 'react'

type ProfileSectionProps = {
  profileEmail: string
  setProfileEmail: (email: string) => void
  profilePassword: string
  setProfilePassword: (password: string) => void
  profileError: string
  profileSuccess: string
  profileLoading: boolean
  onUpdateProfile: (event: SubmitEvent<HTMLFormElement>) => void
}

export default function ProfileSection({
  profileEmail,
  setProfileEmail,
  profilePassword,
  setProfilePassword,
  profileError,
  profileSuccess,
  profileLoading,
  onUpdateProfile,
}: ProfileSectionProps) {
    return (
        <section>
            <h2>Modifica credenziali</h2>
            <form onSubmit={onUpdateProfile}>
                <div>
                    <label htmlFor="profileEmail">Email</label>
                    <input
                    id="profileEmail"
                    type="email"
                    value={profileEmail}
                    onChange={(event) => setProfileEmail(event.target.value)}
                    required
                    />
                </div>

                <div>
                    <label htmlFor="profilePassword">Nuova password</label>
                    <input
                    id="profilePassword"
                    type="password"
                    value={profilePassword}
                    onChange={(event) => setProfilePassword(event.target.value)}
                    placeholder="Lascia vuoto per non modificarla"
                    />
                </div>

                {profileError && <p>{profileError}</p>}
                {profileSuccess && <p>{profileSuccess}</p>}

                <button type="submit" disabled={profileLoading}>
                    {profileLoading ? 'Salvataggio...' : 'Aggiorna profilo'}
                </button>
            </form>
        </section>
    )
}