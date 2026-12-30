
import { Box, Flex, Text, Link, HStack, Button, Menu } from '@chakra-ui/react'
import { NavLink, Link as RouterLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

function Navbar() {
    const { user, logout } = useAuth()
    const navigate = useNavigate()

    return (
        <Box
            bg="#20232b"
            borderBottom="1px solid #414653"
            px={{ base: 3, md: 6 }}
            py={3}
            width="100%"
        >
            <Flex
                align="center"
                justify="space-between"
                gap={3}
                minW="0"
                wrap="wrap"
            >
                <Text
                    fontSize={{ base: 'md', md: 'lg' }}
                    fontWeight="bold"
                    color="white"
                    whiteSpace="nowrap"
                >
                    FastAPI Playground
                </Text>

                <HStack
                    gap={{ base: 3, md: 6 }}
                    flexWrap="wrap"
                    minW="0"
                >
                    <Link asChild color="gray.300">
                        <NavLink to="/dashboard">Dashboard</NavLink>
                    </Link>

                    <Link asChild color="gray.300">
                        <NavLink to="/customers">Customers</NavLink>
                    </Link>

                    <Link asChild color="gray.300">
                        <NavLink to="/tasks">Tasks</NavLink>
                    </Link>

                    <Menu.Root>
                        <Menu.Trigger asChild>
                            <Button
                                variant="secondary"
                                size="sm"
                                maxW={{ base: '140px', md: 'none' }}
                            >
                                <Text truncate>{user?.email}</Text>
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
