import { useCustomers } from '../hooks/useCustomers'

function Customers() {
    const {
        customers,
        customersError,
        customersLoaded,
    } = useCustomers()
    const individualCustomers = customers.filter(
        (customer) => customer.customer_type === 'individual'
    )

    const businessCustomers = customers.filter(
        (customer) => customer.customer_type === 'business'
    )

    return (
        <div>
            <h1>Clienti</h1>
            {!customersLoaded && <p>Caricamento clienti...</p>}
            {customersError && (
                <p>Impossibile caricare i clienti.</p>
            )}

            {customersLoaded && !customersError && customers.length === 0 && (
                <p>Non ci sono ancora clienti.</p>
            )}
            {individualCustomers.length > 0 && (
                <section>
                    <h2>Persone fisiche</h2>
                    <ul>
                        {individualCustomers.map((customer) => (
                            <li key={customer.id}>
                                {customer.first_name} {customer.last_name}
                                {' - '}
                                {customer.email}
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            {businessCustomers.length > 0 && (
                <section>
                    <h2>Aziende</h2>

                    <ul>
                        {businessCustomers.map((customer) => (
                            <li key={customer.id}>
                                {customer.business_name}
                                {' - '}
                                {customer.vat_number}
                                {' - '}
                                {customer.email}
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </div>
    )
}

export default Customers