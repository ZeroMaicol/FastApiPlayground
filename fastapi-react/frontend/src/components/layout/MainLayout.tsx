import { Box } from '@chakra-ui/react'
import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'

function MainLayout() {
    return (
        <Box minH="100vh">
            <Navbar />

            <Box p={6}>
                <Outlet />
            </Box>
        </Box>
    )
}

export default MainLayout