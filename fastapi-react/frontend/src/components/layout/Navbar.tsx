import { Box, Flex, Text, Link, HStack, Button, Menu } from '@chakra-ui/react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Link as RouterLink, useNavigate } from 'react-router-dom'

function Navbar() {
    const { user, logout } = useAuth()
    const navigate = useNavigate()
    return (
        <Box
            bg="#20232b"
            borderBottom="1px solid #414653"
            px={6}
            py={3}
        >
            <Flex align="center" justify="space-between">
                <Text fontSize="lg" fontWeight="bold" color="white">
                    FastAPI Playground
                </Text>

                <HStack gap={6}>
                    <Link asChild color="gray.300" _hover={{ color: 'white' }}>
                        <NavLink
                            to="/dashboard"
                            style={({ isActive }) => ({
                                color: isActive ? '#ffffff' : '#a0aec0',
                                fontWeight: isActive ? '600' : '400',
                                textDecoration: 'none',
                            })}
                        >
                            Dashboard
                        </NavLink>
                    </Link>

                    <Link asChild color="gray.300" _hover={{ color: 'white' }}>
                        <NavLink
                            to="/customers"
                            style={({ isActive }) => ({
                                color: isActive ? '#ffffff' : '#a0aec0',
                                fontWeight: isActive ? '600' : '400',
                                textDecoration: 'none',
                            })}
                        >
                            Customers
                        </NavLink>
                    </Link>
                    <Link asChild color="gray.300" _hover={{ color: 'white' }}>
                        <NavLink
                            to="/tasks"
                            style={({ isActive }) => ({
                                color: isActive ? '#ffffff' : '#a0aec0',
                                fontWeight: isActive ? '600' : '400',
                                textDecoration: 'none',
                            })}
                        >
                            Tasks
                        </NavLink>
                    </Link>
                    <Menu.Root>
                        <Menu.Trigger asChild>
                            <Button variant="secondary">
                                {user?.email}
                            </Button>
                        </Menu.Trigger>

                        <Menu.Positioner>
                            <Menu.Content>
                                <Menu.Item value="profile" asChild>
                                    <RouterLink to="/profile">
                                        Profilo
                                    </RouterLink>
                                </Menu.Item>

                                <Menu.Item
                                    value="logout"
                                    onClick={async () => {
                                        await logout()
                                        navigate('/login', { replace: true })
                                    }}
                                >
                                    Logout
                                </Menu.Item>
                            </Menu.Content>
                        </Menu.Positioner>
                    </Menu.Root>
                </HStack>
            </Flex>
        </Box>
    )
}

export default Navbar