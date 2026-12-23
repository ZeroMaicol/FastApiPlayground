import { useState } from 'react'
import {
    createBusinessCustomer,
    type BusinessCustomerCreate,
    type BusinessCustomer
} from '../../services/customerService'
import axios from 'axios'


type BusinessCustomerFormProps = {
    onCustomerCreated: (customer: BusinessCustomer) => void
}


export default function BusinessCustomerForm({ onCustomerCreated }: BusinessCustomerFormProps) {
    const [businessName, setBusinessName] = useState('')
    const [vatNumber, setVatNumber] = useState('')
    const [pec, setPec] = useState('')
    const [sdiCode, setSdiCode] = useState('')
    const [email, setEmail] = useState('')
    const [phone, setPhone] = useState('')
    const [address, setAddress] = useState('')

    const [successMessage, setSuccessMessage] = useState('')
    const [errorMessage, setErrorMessage] = useState('')
    const [loading, setLoading] = useState(false)

    function resetForm() {
        setBusinessName('')
        setVatNumber('')
        setPec('')
        setSdiCode('')
        setEmail('')
        setPhone('')
        setAddress('')
    }

    async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
        e.preventDefault()

        setErrorMessage('')
        setSuccessMessage('')
        setLoading(true)

        const customerData: BusinessCustomerCreate = {
            business_name: businessName,
            vat_number: vatNumber,
            pec: pec || null,
            sdi_code: sdiCode || null,
            email,
            phone: phone || null,
            address: address || null,
        }

        try {
            const createdCustomer = await createBusinessCustomer(customerData)

            onCustomerCreated(createdCustomer)
            setSuccessMessage('Azienda creata con successo!')
            resetForm()
        } catch (error) {
            if (axios.isAxiosError(error)) {
                if (error.response?.status === 409) {
                    setErrorMessage(error.response.data.detail)
                } else {
                    setErrorMessage('Errore durante la creazione dell’azienda.')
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
            <h3>Nuova azienda</h3>

            <form onSubmit={handleSubmit}>
                <div>
                    <label htmlFor="businessName">Ragione sociale</label>
                    <input
                        id="businessName"
                        type="text"
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        required
                    />
                </div>

                <div>
                    <label htmlFor="vatNumber">Partita IVA</label>
                    <input
                        id="vatNumber"
                        type="text"
                        value={vatNumber}
                        onChange={(e) => setVatNumber(e.target.value)}
                        maxLength={11}
                        required
                    />
                </div>

                <div>
                    <label htmlFor="pec">PEC</label>
                    <input
                        id="pec"
                        type="email"
                        value={pec}
                        onChange={(e) => setPec(e.target.value)}
                    />
                </div>

                <div>
                    <label htmlFor="sdiCode">Codice SDI</label>
                    <input
                        id="sdiCode"
                        type="text"
                        value={sdiCode}
                        onChange={(e) => setSdiCode(e.target.value)}
                        maxLength={7}
                    />
                </div>

                <div>
                    <label htmlFor="businessEmail">Email</label>
                    <input
                        id="businessEmail"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </div>

                <div>
                    <label htmlFor="businessPhone">Telefono</label>
                    <input
                        id="businessPhone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                    />
                </div>

                <div>
                    <label htmlFor="businessAddress">Indirizzo</label>
                    <input
                        id="businessAddress"
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                    />
                </div>
                {successMessage && <p style={{ color: 'green' }}>{successMessage}</p>}
                {errorMessage && <p style={{ color: 'red' }}>{errorMessage}</p>}
                <button type="submit" disabled={loading}>
                    {loading ? 'Creazione in corso...' : 'Crea azienda'}
                </button>
            </form>
        </div>
    )
}