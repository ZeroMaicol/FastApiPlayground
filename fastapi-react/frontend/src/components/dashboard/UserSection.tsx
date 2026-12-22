import type { SubmitEvent } from 'react'
import type { User } from '../../services/userService'

type UserSectionProps = {
  users: User[]
  usersError: boolean
  usersLoading: boolean
  usersLoaded: boolean

  employeeEmail: string
  setEmployeeEmail: (value: string) => void
  employeePassword: string
  setEmployeePassword: (value: string) => void
  employeeError: string
  employeeSuccess: string
  employeeLoading: boolean
  onCreateEmployee: (event: SubmitEvent<HTMLFormElement>) => void

  editingUserId: number | null
  setEditingUserId: (id: number | null) => void
  editEmployeeEmail: string
  setEditEmployeeEmail: (value: string) => void
  editEmployeePassword: string
  setEditEmployeePassword: (value: string) => void
  editEmployeeError: string
  setEditEmployeeError: (value: string) => void
  editEmployeeSuccess: string
  setEditEmployeeSuccess: (value: string) => void
  editEmployeeLoading: boolean
  onUpdateEmployee: (event: SubmitEvent<HTMLFormElement>) => void

  deleteEmployeeError: string
  deleteEmployeeLoading: number | null
  onDeleteEmployee: (id: number) => void
}
export default function UserSection({
  users,
  usersError,
  usersLoading,
  usersLoaded,
  employeeEmail,
  setEmployeeEmail,
  employeePassword,
  setEmployeePassword,
  employeeError,
  employeeSuccess,
  employeeLoading,
  onCreateEmployee,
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
  onUpdateEmployee,
  deleteEmployeeError,
  deleteEmployeeLoading,
  onDeleteEmployee,
}: UserSectionProps) {
    return (
        <div>
          <h2>Pannello amministratore</h2>
          <p>Totale utenti: {users.length}</p>
          <p>
            Admin: {users.filter((item) => item.role === 'admin').length}
          </p>

          <p>
            Employee: {users.filter((item) => item.role === 'employee').length}
          </p>
          {usersError && (<p>Impossibile caricare gli utenti.</p>)}
          {usersLoading && <p>Caricamento utenti...</p>}
          {usersLoaded && !usersError && users.length === 0 && (
            <p>Non ci sono utenti da visualizzare.</p>
          )}
          <h2>Crea un dipendente</h2>
          <form onSubmit={onCreateEmployee}>
            <div>
              <label htmlFor="employee-email">Email</label>
              <input
                id="employee-email"
                type="email"
                required
                value={employeeEmail}
                onChange={(event) => setEmployeeEmail(event.target.value)}
              />
            </div>

            <div>
              <label htmlFor="employee-password">Password</label>
              <input
                id="employee-password"
                type="password"
                required
                value={employeePassword}
                onChange={(event) => setEmployeePassword(event.target.value)}
              />
            </div>

            {employeeError && <p>{employeeError}</p>}
            {employeeSuccess && <p>{employeeSuccess}</p>}

            <button type="submit" disabled={employeeLoading}>
              {employeeLoading ? 'Creazione in corso...' : 'Crea dipendente'}
            </button>
          </form>
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Email</th>
                <th>Ruolo</th>
                <th>Azioni</th>
              </tr>
            </thead>

            <tbody>
              {users.map((item) => (
                <tr key={item.id}>
                  <td>{item.id}</td>
                  <td>{item.email}</td>
                  <td>{item.role}</td>
                  <td>
                    {item.role === 'employee' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingUserId(item.id)
                            setEditEmployeeEmail(item.email)
                            setEditEmployeePassword('')
                            setEditEmployeeError('')
                            setEditEmployeeSuccess('')
                          }}
                        >
                          Modifica
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteEmployee(item.id)}
                          disabled={deleteEmployeeLoading === item.id}
                        >
                          {deleteEmployeeLoading === item.id ? 'Eliminazione...' : 'Elimina'}
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {deleteEmployeeError && <p>{deleteEmployeeError}</p>}
          {editingUserId !== null && (
            <div className="modal-overlay">
            <div className="modal-content">
              <h3>Modifica dipendente</h3>
              <form onSubmit={onUpdateEmployee}>
                <div>
                  <label htmlFor="edit-employee-email">Email</label>
                  <input
                    id="edit-employee-email"
                    type="email"
                    required
                    value={editEmployeeEmail}
                    onChange={(event) => setEditEmployeeEmail(event.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="edit-employee-password">
                    Nuova password
                  </label>
                  <input
                    id="edit-employee-password"
                    type="password"
                    value={editEmployeePassword}
                    onChange={(event) => setEditEmployeePassword(event.target.value)}
                    placeholder="Lascia vuoto per non modificarla"
                  />
                </div>
                {editEmployeeError && <p>{editEmployeeError}</p>}
                {editEmployeeSuccess && <p>{editEmployeeSuccess}</p>}
                <button type="submit" disabled={editEmployeeLoading}>
                  {editEmployeeLoading ? 'Salvataggio...' : 'Salva modifiche'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingUserId(null)}
                  disabled={editEmployeeLoading}
                >
                  Annulla
                </button>
              </form>
            </div>
            </div>
          )}
        </div>
    )
}