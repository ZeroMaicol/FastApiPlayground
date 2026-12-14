import { createContext, useEffect, useState } from "react"
import {
  Container,
  Stack,
} from "@chakra-ui/react";

interface User {
    id: string
    name: string,
    email: string,
}

const UserContext = createContext({
    users: [], fetchUsers: () => {}
})

const Users = () => {
    const[users, setUsers] = useState([]);
    const fetchUsers = async () => {
        const response = await fetch("http://localhost:8000/users")
        const users = await response.json();
        setUsers(users)
    }
    useEffect(() => {
        fetchUsers()
    }, [])
    return (
        <UserContext.Provider value={{users, fetchUsers}}>
            <Container maxW="container.xl" pt="100px">
                <Stack gap="5">
                    {users.map((x: User) => (
                        <b key={x.id}> user: {x.name} with mail: {x.email} </b>
                    ))}
                </Stack>
            </Container>
        </UserContext.Provider>
    )
}

export default Users