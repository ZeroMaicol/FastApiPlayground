import {
    createSystem,
    defaultConfig,
    defineRecipe,
} from '@chakra-ui/react'

const buttonRecipe = defineRecipe({
    base: {
        borderRadius: '8px',
        fontWeight: '600',
        transition: 'all 0.2s ease',
        cursor: 'pointer',
        _disabled: {
            opacity: 0.5,
            cursor: 'not-allowed',
        },
    },
    variants: {
        variant: {
            primary: {
                bg: '#646cff',
                color: '#ffffff',
                border: '1px solid #646cff',
                _hover: {
                    bg: '#535bf2',
                    borderColor: '#535bf2',
                },
            },
            secondary: {
                bg: '#333333',
                color: '#eeeeee',
                border: '1px solid #555555',
                _hover: {
                    bg: '#444444',
                },
            },
            danger: {
                bg: '#dc3545',
                color: '#ffffff',
                border: '1px solid #dc3545',
                _hover: {
                    bg: '#bb2d3b',
                },
            },
            success: {
                bg: '#198754',
                color: '#ffffff',
                border: '1px solid #198754',
                _hover: {
                    bg: '#157347',
                },
            },
        },
    },
})

const chakraSystem = createSystem(defaultConfig, {
    globalCss: {
        'html, body': {
            bg: '#242424',
            color: '#ffffff',
        },
    },
    theme: {
        recipes: {
            button: buttonRecipe,
        },
    },
})

export default chakraSystem