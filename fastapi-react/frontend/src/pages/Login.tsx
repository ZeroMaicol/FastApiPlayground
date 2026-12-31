import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { loginUser } from '../services/authService'
import {
  Box,
  Button,
  Heading,
  Input,
  Link as ChakraLink,
  Stack,
  Text,
  Spinner,
} from '@chakra-ui/react'
import axios from 'axios'

function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const [message] = useState<string | null>(
    location.state?.message ?? null
  )
  useEffect(() => {
    if (message) {
      navigate(location.pathname, {
        replace: true,
        state: null,
      })
    }
  }, [])
  const { login, isAuthenticated, loading: authLoading } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const user = await loginUser({ email, password })
      login(user)
      navigate('/dashboard')
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401 || error.response?.status === 422) {
          setError('Email o password non corrette.')
        } else if (!error.response) {
          setError('Impossibile raggiungere il server. Controlla la connessione.')
        } else {
          setError('Si è verificato un errore. Riprova.')
        }
      } else {
        setError('Errore imprevisto.')
      }
    } finally {
      setLoading(false)
    }
  }

  if (authLoading) {
    return (
      <Box
        minH="100vh"
        display="flex"
        flexDirection="column"
        alignItems="center"
        justifyContent="center"
        gap={4}
        bg="#1a1a1a"
        color="#f5f5f5"
      >
        <Heading size="lg">
          FastApiPlayground
        </Heading>

        <Spinner size="lg" color="blue.300" />

        <Text fontSize="sm" color="fg.muted">
          Verifica sessione...
        </Text>
      </Box>
    )
  }

  if (isAuthenticated && !message) {
    return <Navigate to="/dashboard" replace />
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
        maxW="420px"
        p={6}
        borderWidth="1px"
        borderRadius="lg"
        bg="#252525"
        color="#f5f5f5"
        borderColor="#444"
      >
        <Heading size="2xl" mb={6} textAlign="center">
          Accedi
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
            </Box>
            {message && (
              <Text color="green.400" fontSize="sm">
                {message}
              </Text>
            )}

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
              Accedi
            </Button>
          </Stack>
        </form>
        <Text mt={5} textAlign="center" fontSize="sm" color="fg.muted">
          Non hai un account?{' '}
          <ChakraLink asChild color="blue.300" fontWeight="semibold">
            <Link to="/register">Registrati</Link>
          </ChakraLink>
        </Text>
      </Box>
    </Box >
  )
}

export default Login