import { ChakraProvider } from '@chakra-ui/react'
import { defaultSystem } from '@chakra-ui/react'
import { AuthProvider } from './context/AuthContext'
import AppRouter from './routes/AppRouter'
import './App.css'

function App() {
  return (
    <ChakraProvider value={defaultSystem}>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </ChakraProvider>
  )
}

export default App
