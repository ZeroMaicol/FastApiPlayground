import type { SubmitEvent } from 'react'
import {
    Box,
    Card,
    Heading,
    Stack,
    Button,
    Text,
    Input
} from '@chakra-ui/react'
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
        <Card.Root
            variant="outline"
            borderRadius="lg"
            bg="#252525"
            color="#f5f5f5"
            borderColor="#444"
        >
            <Card.Body>
                <Stack gap={4}>
                    <Box>
                        <Heading size="lg">
                            La tua organizzazione
                        </Heading>
                        <Text color="fg.muted" fontSize="sm">
                            Informazioni e gestione dell'organizzazione.
                        </Text>
                    </Box>

                    <Box>
                        <Text color="fg.muted" fontSize="xs">
                            Nome organizzazione
                        </Text>
                        <Text fontWeight="semibold">
                            {organization.name}
                        </Text>
                    </Box>

                    <Box>
                        <Text color="fg.muted" fontSize="xs">
                            ID organizzazione
                        </Text>
                        <Text fontWeight="medium">
                            {organization.id}
                        </Text>
                    </Box>

                    {isAdmin && (
                        <Box>
                            <Heading size="md" mb={3}>
                                Modifica organizzazione
                            </Heading>

                            <form onSubmit={onUpdateOrganization}>
                                <Stack gap={3}>
                                    <Input
                                        type="text"
                                        value={organizationName}
                                        onChange={(event) => setOrganizationName(event.target.value)}
                                        bg="bg"
                                        color="fg"
                                        required
                                    />

                                    {organizationUpdateError && (
                                        <Text color="red.400" fontSize="sm">
                                            {organizationUpdateError}
                                        </Text>
                                    )}

                                    {organizationUpdateSuccess && (
                                        <Text color="green.400" fontSize="sm">
                                            {organizationUpdateSuccess}
                                        </Text>
                                    )}

                                    <Button
                                        type="submit"
                                        variant="primary"
                                        alignSelf="flex-end"
                                        loading={organizationUpdateLoading}
                                        disabled={organizationUpdateLoading}
                                    >
                                        Salva modifiche
                                    </Button>
                                </Stack>
                            </form>
                        </Box>
                    )}
                </Stack>
            </Card.Body>
        </Card.Root >
    )
}