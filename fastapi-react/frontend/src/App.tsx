import { AuthProvider } from './context/AuthContext'
import AppRouter from './routes/AppRouter'
import {
    ChakraProvider,
} from '@chakra-ui/react'
import chakraSystem from './theme.ts'

function App() {
  return (
    <ChakraProvider value={chakraSystem}>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </ChakraProvider>
  )
}

export default App
