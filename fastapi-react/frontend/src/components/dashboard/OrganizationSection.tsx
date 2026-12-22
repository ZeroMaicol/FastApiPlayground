import type { SubmitEvent } from 'react'
import type { Organization } from '../../services/organizationService'

type OrganizationSectionProps = {
  organization: Organization
  organizationName: string
  setOrganizationName: (name: string) => void
  organizationUpdateError: string
  organizationUpdateSuccess: string
  organizationUpdateLoading: boolean
  onUpdateOrganization: (event: SubmitEvent<HTMLFormElement>) => void
  isAdmin: boolean
}

export default function OrganizationSection({
  organization,
  organizationName,
  setOrganizationName,
  organizationUpdateError,
  organizationUpdateSuccess,
  organizationUpdateLoading,
  onUpdateOrganization,
  isAdmin,
}: OrganizationSectionProps) {
    return ( 
        <div>
            <h2>La tua organizzazione</h2>
            <p>Nome: {organization.name}</p>
            <p>ID: {organization.id}</p>

            {isAdmin && (
            <form onSubmit={onUpdateOrganization}>
                <h3>Modifica organizzazione</h3>
                <input
                    type="text"
                    value={organizationName}
                    onChange={(event) => setOrganizationName(event.target.value)}
                />
                <button type="submit" disabled={organizationUpdateLoading}>
                    {organizationUpdateLoading ? 'Salvataggio...' : 'Salva modifiche'}
                </button>
                    {organizationUpdateError && <p>{organizationUpdateError}</p>}
                    {organizationUpdateSuccess && <p>{organizationUpdateSuccess}</p>}
                </form>
            )}
        </div>
    )
}