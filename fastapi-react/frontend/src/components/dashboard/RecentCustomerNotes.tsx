import { useEffect, useState } from 'react'
import { Box, Heading, Text, Stack, Button } from '@chakra-ui/react'
import { useNavigate } from 'react-router-dom'
import {
    getRecentCustomerNotes,
    type RecentCustomerNote
} from '../../services/customerNoteService'


function RecentCustomerNotes() {
    const [notes, setNotes] = useState<RecentCustomerNote[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(false)

    const navigate = useNavigate()

    useEffect(() => {
        async function loadNotes() {
            try {
                const data = await getRecentCustomerNotes()
                setNotes(data)
            } catch (error) {
                console.error('Errore nel recupero delle note recenti:', error)
                setError(true)
            } finally {
                setLoading(false)
            }
        }

        loadNotes()
    }, [])

    function getCustomerName(note: RecentCustomerNote) {
        if (note.customer.customer_type === 'individual') {
            return `${note.customer.first_name} ${note.customer.last_name}`
        }

        return note.customer.business_name
    }

    return (
        <Box p={4} borderWidth="1px" borderRadius="lg"
            bg="#252525" color="#f5f5f5" borderColor="#444">
            <Heading size="md" mb={4}>
                Note recenti
            </Heading>

            {loading && (
                <Text color="fg.muted">Caricamento note...</Text>
            )}

            {error && (
                <Text color="red.400">
                    Impossibile caricare le note recenti.
                </Text>
            )}

            {!loading && !error && notes.length === 0 && (
                <Text color="fg.muted">
                    Non hai ancora creato note.
                </Text>
            )}

            {!loading && !error && notes.length > 0 && (
                <Stack gap={4}>
                    {notes.map(note => (
                        <Box key={note.id} p={3} borderWidth="1px"
                            borderColor="#444" borderRadius="md">
                            <Text fontWeight="bold">
                                {getCustomerName(note)}
                            </Text>

                            <Text mt={1}>
                                {note.content}
                            </Text>

                            <Text mt={2} fontSize="xs" color="fg.muted">
                                {new Date(note.updated_at).toLocaleString('it-IT')}
                            </Text>

                            <Button
                                size="sm"
                                mt={2}
                                variant="secondary"
                                onClick={() => navigate('/customers', {
                                    state: { customerId: note.customer_id }
                                })}
                            >
                                Vai al cliente
                            </Button>
                        </Box>
                    ))}
                </Stack>
            )}
        </Box>
    )
}

export default RecentCustomerNotes