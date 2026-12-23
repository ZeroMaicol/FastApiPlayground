import { useState } from 'react'
import {
    createIndividualCustomer,
    type IndividualCustomerCreate,
    type IndividualCustomer
} from '../../services/customerService'
import axios from 'axios'

type IndividualCustomerFormProps = {
    onCustomerCreated: (customer: IndividualCustomer) => void
}

export default function IndividualCustomerForm({ onCustomerCreated }: IndividualCustomerFormProps) {
    const [firstName, setFirstName] = useState('')
    const [lastName, setLastName] = useState('')
    const [taxCode, setTaxCode] = useState('')
    const [email, setEmail] = useState('')
    const [phone, setPhone] = useState('')
    const [address, setAddress] = useState('')

    const [loading, setLoading] = useState(false)
    const [successMessage, setSuccessMessage] = useState('')
    const [errorMessage, setErrorMessage] = useState('')

    function resetForm() {
        setFirstName('')
        setLastName('')
        setTaxCode('')
        setEmail('')
        setPhone('')
        setAddress('')
    }

    async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
        e.preventDefault()
        setErrorMessage('')
        setSuccessMessage('')
        const customerData: IndividualCustomerCreate = {
            first_name: firstName,
            last_name: lastName,
            tax_code: taxCode,
            email,
            phone: phone || null,
            address: address || null,
        }
        setLoading(true)
        try {
            const createdCustomer = await createIndividualCustomer(customerData)
            onCustomerCreated(createdCustomer)
            setSuccessMessage('Cliente creato con successo!')
            resetForm()
        } catch (error) {
            if (axios.isAxiosError(error)) {
                if (error.response?.status === 409) {
                    setErrorMessage(error.response.data.detail)
                } else {
                    setErrorMessage('Errore durante la creazione del cliente.')
                }
            } else {
                setErrorMessage('Si è verificato un errore imprevisto.')
            }
        } finally {
            setLoading(false)
        }
    }
    return (
        <div>
            <h3>Nuova persona fisica</h3>

            <form onSubmit={handleSubmit}>
                <div>
                    <label htmlFor="firstName">Nome</label>
                    <input
                        id="firstName"
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        required
                    />
                </div>

                <div>
                    <label htmlFor="lastName">Cognome</label>
                    <input
                        id="lastName"
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        required
                    />
                </div>

                <div>
                    <label htmlFor="taxCode">Codice fiscale</label>
                    <input
                        id="taxCode"
                        type="text"
                        value={taxCode}
                        maxLength={16}
                        onChange={(e) => setTaxCode(e.target.value)}
                        required
                    />
                </div>

                <div>
                    <label htmlFor="email">Email</label>
                    <input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </div>

                <div>
                    <label htmlFor="phone">Telefono</label>
                    <input
                        id="phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                    />
                </div>

                <div>
                    <label htmlFor="address">Indirizzo</label>
                    <input
                        id="address"
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                    />
                </div>
                {successMessage && (
                    <p style={{ color: 'green' }}>{successMessage}</p>
                )}
                {errorMessage && (
                    <p style={{ color: 'red' }}>{errorMessage}</p>
                )}
                <button type="submit" disabled={loading}>{loading ? 'Creazione in corso...' : 'Crea cliente'}</button>
            </form>
        </div>
    )
}