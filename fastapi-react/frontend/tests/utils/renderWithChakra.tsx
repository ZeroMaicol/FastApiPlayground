import type { ReactNode } from 'react'
import { render } from '@testing-library/react'
import { ChakraProvider } from '@chakra-ui/react'
import chakraSystem from '../../src/theme'

export function renderWithChakra(ui: ReactNode) {
    return render(
        <ChakraProvider value={chakraSystem}>
            {ui}
        </ChakraProvider>
    )
}