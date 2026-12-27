import { useAuth } from '../context/AuthContext'
import ProfileSection from '../components/profile/ProfileSection'
import { useProfile } from '../hooks/useProfile'
import { useNavigate } from 'react-router-dom'
import { Box, Text, Heading, SimpleGrid, Stack } from '@chakra-ui/react'
function Profile() {
    const navigate = useNavigate()
    const { user, login, logout } = useAuth()

    async function handleLogout(message?: string) {
        navigate('/login', {
            replace: true,
            state: message ? { message } : undefined,
        })
        await logout()
    }

    const {
        profileEmail,
        setProfileEmail,
        profilePassword,
        setProfilePassword,
        profileError,
        profileSuccess,
        profileLoading,
        handleUpdateProfile,
    } = useProfile({
        login,
        handleLogout,
    }, user?.email ?? '')

    return (
        <Stack gap={6}>
        <Box>
            <Heading size="2xl">
                Il mio profilo
            </Heading>
            <Text color="fg.muted">
                Gestisci le informazioni del tuo account e aggiorna le tue credenziali.
            </Text>
        </Box>
            <Box mb={6}>
                <Heading size="lg" mb={4}>
                    Informazioni account
                </Heading>

                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <Box>
                        <Text fontSize="sm" color="fg.muted">
                            ID utente
                        </Text>
                        <Text fontWeight="medium">
                            {user?.id}
                        </Text>
                    </Box>

                    <Box>
                        <Text fontSize="sm" color="fg.muted">
                            Ruolo
                        </Text>
                        <Text fontWeight="medium">
                            {user?.role === 'admin' ? 'Amministratore' : 'Dipendente'}
                        </Text>
                    </Box>
                </SimpleGrid>
            </Box>
            <ProfileSection
                profileEmail={profileEmail}
                setProfileEmail={setProfileEmail}
                profilePassword={profilePassword}
                setProfilePassword={setProfilePassword}
                profileError={profileError}
                profileSuccess={profileSuccess}
                profileLoading={profileLoading}
                onUpdateProfile={handleUpdateProfile}
            />
        </Stack>
    )
}

export default Profile