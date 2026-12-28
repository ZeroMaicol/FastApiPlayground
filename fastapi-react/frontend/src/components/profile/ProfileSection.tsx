import type { SubmitEvent } from 'react'
import { Box, Button, Heading, Input, Stack, Text } from '@chakra-ui/react'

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
        <Box
            p={5}
            borderWidth="1px"
            borderRadius="lg"
            bg="#252525"
            color="#f5f5f5"
            borderColor="#444"
        >
            <Stack gap={4}>
                <Heading size="lg">
                    Modifica credenziali
                </Heading>
                <form onSubmit={onUpdateProfile}>
                    <Stack gap={3}>
                        <Box>
                            <Text mb={1} fontSize="sm" fontWeight="medium">
                                Email
                            </Text>
                            <Input
                                id="profileEmail"
                                type="email"
                                value={profileEmail}
                                onChange={(event) => setProfileEmail(event.target.value)}
                                required
                            />
                        </Box>

                        <Box>
                            <Text mb={1} fontSize="sm" fontWeight="medium">
                                Nuova password
                            </Text>
                            <Input
                                id="profilePassword"
                                type="password"
                                value={profilePassword}
                                onChange={(event) => setProfilePassword(event.target.value)}
                                placeholder="Lascia vuoto per non modificarla"
                            />
                        </Box>

                        {profileError && (
                            <Text color="red.400" fontSize="sm">
                                {profileError}
                            </Text>
                        )}

                        {profileSuccess && (
                            <Text color="green.400" fontSize="sm">
                                {profileSuccess}
                            </Text>
                        )}

                        <Button
                            type="submit"
                            variant="primary"
                            alignSelf="flex-end"
                            loading={profileLoading}
                            disabled={profileLoading}
                        >
                            Aggiorna profilo
                        </Button>
                    </Stack>
                </form>
            </Stack>
        </Box>
    )
}