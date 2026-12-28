import { useState, type SubmitEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { registerUser } from '../services/authService'
import axios from 'axios'
import {
  Box,
  Button,
  Heading,
  Input,
  Link as ChakraLink,
  Stack,
  Text,
} from '@chakra-ui/react'
import { Link } from 'react-router-dom'

function Register() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [organizationName, setOrganizationName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (password != confirmPassword) {
      setError('La password di conferma non corrisponde a quella inserita')
      return
    }
    if (password.length < 8 || password.length > 128) {
      setError('La password deve contenere tra 8 e 128 caratteri.')
      return
    }
    setLoading(true)
    try {
      await registerUser({ email, password, organization_name: organizationName })
      navigate('/login')
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 409) {
          setError('Questa email è già registrata.')
        } else if (error.response?.status === 422) {
          const details = error.response.data.detail
          setError(
            Array.isArray(details)
              ? details.map((item) => {
                if (item.loc.includes('email')) {
                  return 'Inserisci un indirizzo email valido.'
                }

                return item.msg.replace('Value error, ', '')
              }).join(' ')
              : 'Dati non validi.'
          )
        } else {
          setError('Errore durante la registrazione. Riprova.')
        }
      } else {
        setError('Errore imprevisto.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box
      minH="100vh"
      display="flex"
      alignItems="center"
      justifyContent="center"
      p={4}
    >
      <Box
        width="100%"
        maxW="450px"
        p={6}
        borderWidth="1px"
        borderRadius="lg"
        bg="#252525"
        color="#f5f5f5"
        borderColor="#444"
      >
        <Stack gap={5}>
          <Heading size="2xl" textAlign="center">
            Crea il tuo account
          </Heading>

          <form onSubmit={handleSubmit}>
            <Stack gap={4}>
              <Box>
                <Text mb={1} fontSize="sm" fontWeight="medium">
                  Email
                </Text>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </Box>

              <Box>
                <Text mb={1} fontSize="sm" fontWeight="medium">
                  Password
                </Text>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
                <Text mt={1} fontSize="xs" color="fg.muted">
                  Deve contenere tra 8 e 128 caratteri.
                </Text>
              </Box>

              <Box>
                <Text mb={1} fontSize="sm" fontWeight="medium">
                  Conferma password
                </Text>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  required
                />
              </Box>

              <Box>
                <Text mb={1} fontSize="sm" fontWeight="medium">
                  Nome organizzazione
                </Text>
                <Input
                  id="organizationName"
                  type="text"
                  value={organizationName}
                  onChange={(event) => setOrganizationName(event.target.value)}
                  required
                />
              </Box>

              {error && (
                <Text color="red.400" fontSize="sm">
                  {error}
                </Text>
              )}

              <Button
                type="submit"
                variant="primary"
                width="100%"
                loading={loading}
                disabled={loading}
              >
                Registrati
              </Button>
            </Stack>
          </form>
          <Text textAlign="center" fontSize="sm" color="fg.muted">
            Hai già un account?{' '}
            <ChakraLink asChild color="blue.300" fontWeight="semibold">
              <Link to="/login">Accedi</Link>
            </ChakraLink>
          </Text>
        </Stack>
      </Box>
    </Box>
  )
}

export default Register