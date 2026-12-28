import {
    Dialog,
    Portal,
    Button,
} from '@chakra-ui/react'

import CustomerNotes from './CustomerNotes'

type CustomerNotesDialogProps = {
    customerId: number
    userId: number
    userRole: string
    assignedUserId: number | null
    open: boolean
    onClose: () => void
}

export default function CustomerNotesDialog({
    customerId,
    userId,
    userRole,
    assignedUserId,
    open,
    onClose,
}: CustomerNotesDialogProps) {
    return (
        <Dialog.Root
            open={open}
            motionPreset="none"
            onOpenChange={(e) => {
                if (!e.open) onClose()
            }}
            size="lg"
        >
            <Portal>
                <Dialog.Backdrop />
                <Dialog.Positioner>
                    <Dialog.Content>
                        <Dialog.Header>
                            <Dialog.Title>Note e attività</Dialog.Title>
                        </Dialog.Header>

                        <Dialog.Body>
                            <CustomerNotes
                                customerId={customerId}
                                userId={userId}
                                userRole={userRole}
                                assignedUserId={assignedUserId} />
                        </Dialog.Body>

                        <Dialog.Footer>
                            <Button
                                variant="secondary"
                                onClick={onClose}
                            >
                                Chiudi
                            </Button>
                        </Dialog.Footer>
                    </Dialog.Content>
                </Dialog.Positioner>
            </Portal>
        </Dialog.Root>
    )
}