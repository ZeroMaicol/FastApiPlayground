
import { useEffect, useState } from 'react'
import {
    Box,
    Text,
    Stack,
    Textarea,
    Button,
    HStack,
    Dialog,
    Portal,
} from '@chakra-ui/react'

import type { CustomerNote } from '../../services/customerNoteService'
import { getCustomerNotes, createCustomerNote, updateCustomerNote, deleteCustomerNote } from '../../services/customerNoteService'

type CustomerNotesProps = {
    customerId: number
    userId: number
    userRole: string
    assignedUserId: number | null
}

export default function CustomerNotes({
    customerId,
    userId,
    userRole,
    assignedUserId,
}: CustomerNotesProps) {
    const [notes, setNotes] = useState<CustomerNote[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [errorMessage, setErrorMessage] = useState('')
    const [newNote, setNewNote] = useState('')
    const [isSaving, setIsSaving] = useState(false)
    const [editingNoteId, setEditingNoteId] = useState<number | null>(null)
    const [editedContent, setEditedContent] = useState('')
    const [noteToDelete, setNoteToDelete] = useState<number | null>(null)

    const canCreateNote =
        userRole === 'admin' ||
        (userRole === 'employee' && assignedUserId === userId)

    function canManageNote(note: CustomerNote) {
        return (
            userRole === 'admin' ||
            (
                userRole === 'employee' &&
                note.user_id === userId &&
                assignedUserId === userId
            )
        )
    }

    useEffect(() => {
        async function loadNotes() {
            try {
                setIsLoading(true)
                setErrorMessage('')

                const data = await getCustomerNotes(customerId)
                setNotes(data)
            } catch {
                setErrorMessage('Errore durante il caricamento delle note.')
            } finally {
                setIsLoading(false)
            }
        }

        loadNotes()
    }, [customerId])

    async function handleCreateNote() {
        if (!newNote.trim()) return

        try {
            setIsSaving(true)
            setErrorMessage('')

            const createdNote = await createCustomerNote(customerId, {
                content: newNote,
            })

            setNotes((currentNotes) => [createdNote, ...currentNotes])
            setNewNote('')
        } catch {
            setErrorMessage('Errore durante il salvataggio della nota.')
        } finally {
            setIsSaving(false)
        }
    }
    async function handleUpdateNote(noteId: number) {
        if (!editedContent.trim()) return

        try {
            setIsSaving(true)
            setErrorMessage('')

            const updatedNote = await updateCustomerNote(
                customerId,
                noteId,
                { content: editedContent }
            )

            setNotes((currentNotes) =>
                currentNotes.map((note) =>
                    note.id === noteId ? updatedNote : note
                )
            )

            setEditingNoteId(null)
            setEditedContent('')
        } catch {
            setErrorMessage('Errore durante la modifica della nota.')
        } finally {
            setIsSaving(false)
        }
    }
    async function handleDeleteNote(noteId: number) {
        try {
            setIsSaving(true)
            setErrorMessage('')

            await deleteCustomerNote(customerId, noteId)

            setNotes((currentNotes) =>
                currentNotes.filter((note) => note.id !== noteId)
            )
        } catch {
            setErrorMessage('Errore durante l eliminazione della nota.')
        } finally {
            setIsSaving(false)
        }
    }
    return (
        <Box>
            <Stack gap={5}>
                {canCreateNote && (
                    <Stack gap={2}>
                        <Textarea
                            placeholder="Scrivi una nuova nota..."
                            value={newNote}
                            onChange={(e) => setNewNote(e.target.value)}
                            rows={3}
                            resize="vertical"
                        />

                        <Button
                            variant="primary"
                            alignSelf="flex-end"
                            onClick={handleCreateNote}
                            loading={isSaving}
                            disabled={!newNote.trim() || isSaving}
                        >
                            Aggiungi nota
                        </Button>
                    </Stack>
                )}
                <Stack gap={3}>
                    {isLoading && <Text>Caricamento note...</Text>}

                    {errorMessage && (
                        <Text color="red.400">{errorMessage}</Text>
                    )}

                    {!isLoading && !errorMessage && notes.length > 0 && (
                        <Stack gap={3}>
                            {notes.map((note) => (
                                <Box
                                    key={note.id}
                                    p={4}
                                    borderWidth="1px"
                                    borderColor="border"
                                    borderRadius="lg"
                                >
                                    <HStack justify="space-between" align="center">
                                        <Text fontSize="xs" color="fg.muted">
                                            {note.user?.email ?? 'Utente eliminato'}
                                        </Text>

                                        <Text fontSize="xs" color="fg.muted">
                                            {new Date(note.created_at).toLocaleString('it-IT')}
                                        </Text>
                                    </HStack>
                                    {editingNoteId === note.id ? (
                                        <Stack gap={2}>
                                            <Textarea
                                                value={editedContent}
                                                onChange={(e) => setEditedContent(e.target.value)}
                                                rows={3}
                                                resize="vertical"
                                            />

                                            <HStack justify="flex-end">
                                                <Button
                                                    variant="secondary"
                                                    onClick={() => {
                                                        setEditingNoteId(null)
                                                        setEditedContent('')
                                                    }}
                                                >
                                                    Annulla
                                                </Button>

                                                <Button
                                                    variant="primary"
                                                    onClick={() => handleUpdateNote(note.id)}
                                                    loading={isSaving}
                                                    disabled={!editedContent.trim() || isSaving}
                                                >
                                                    Salva
                                                </Button>
                                            </HStack>
                                        </Stack>
                                    ) : (
                                        <Stack gap={2}>
                                            <Text>{note.content}</Text>

                                            {canManageNote(note) && (
                                                <HStack justify="flex-end">
                                                    <Button
                                                        variant="secondary"
                                                        size="sm"
                                                        onClick={() => {
                                                            setEditingNoteId(note.id)
                                                            setEditedContent(note.content)
                                                        }}
                                                    >
                                                        Modifica
                                                    </Button>

                                                    <Button
                                                        variant="danger"
                                                        size="sm"
                                                        onClick={() => setNoteToDelete(note.id)}
                                                        loading={isSaving}
                                                    >
                                                        Elimina
                                                    </Button>
                                                    <Dialog.Root
                                                        open={noteToDelete !== null}
                                                        onOpenChange={(e) => {
                                                            if (!e.open) setNoteToDelete(null)
                                                        }}
                                                        motionPreset="none"
                                                        size="sm"
                                                    >
                                                        <Portal>
                                                            <Dialog.Backdrop />
                                                            <Dialog.Positioner>
                                                                <Dialog.Content>
                                                                    <Dialog.Header>
                                                                        <Dialog.Title>Eliminare la nota?</Dialog.Title>
                                                                    </Dialog.Header>

                                                                    <Dialog.Body>
                                                                        <Text>
                                                                            Questa operazione è irreversibile. Vuoi davvero eliminare questa nota?
                                                                        </Text>
                                                                    </Dialog.Body>

                                                                    <Dialog.Footer>
                                                                        <Button
                                                                            variant="secondary"
                                                                            onClick={() => setNoteToDelete(null)}
                                                                        >
                                                                            Annulla
                                                                        </Button>

                                                                        <Button
                                                                            variant="danger"
                                                                            loading={isSaving}
                                                                            onClick={async () => {
                                                                                if (noteToDelete !== null) {
                                                                                    await handleDeleteNote(noteToDelete)
                                                                                    setNoteToDelete(null)
                                                                                }
                                                                            }}
                                                                        >
                                                                            Elimina
                                                                        </Button>
                                                                    </Dialog.Footer>
                                                                </Dialog.Content>
                                                            </Dialog.Positioner>
                                                        </Portal>
                                                    </Dialog.Root>
                                                </HStack>
                                            )}
                                        </Stack>
                                    )}
                                </Box>
                            ))}
                        </Stack>
                    )}
                </Stack>
            </Stack>
        </Box>
    )
}
