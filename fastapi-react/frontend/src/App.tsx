import { ChakraProvider } from '@chakra-ui/react'
import { defaultSystem } from '@chakra-ui/react'
import Header from './components/Header'
import Todos from './components/Todos'
import UserCreate from './components/UserCreate'
import './App.css'

function App() {
  return (
    <ChakraProvider value={defaultSystem}>
      <Header />
      <Todos />
      <UserCreate />
    </ChakraProvider>
  )
}

export default App
