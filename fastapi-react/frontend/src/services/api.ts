import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

let csrfRequest: Promise<void> | null = null

function getCsrfToken(): string | undefined {
  const cookie = document.cookie
    .split('; ')
    .find((item) => item.startsWith('csrf_token='))

  return cookie?.substring('csrf_token='.length)
}

api.interceptors.request.use(async (config) => {
  const method = config.method?.toUpperCase()

  const unsafeMethods = ['POST', 'PUT', 'PATCH', 'DELETE']

  if (!method || !unsafeMethods.includes(method)) {
    return config
  }

  let csrfToken = getCsrfToken()

  if (!csrfToken) {
    csrfRequest ??= api.get('/users/csrf')
      .then(() => undefined)
      .finally(() => {
        csrfRequest = null
      })

    await csrfRequest
    csrfToken = getCsrfToken()
    console.log('CSRF token disponibile:', Boolean(csrfToken))
  }

  if (!csrfToken) {
    throw new Error('CSRF token non disponibile')
  }
  console.log('Invio richiesta:', config.method, config.url)
  config.headers.set('X-CSRF-Token', csrfToken)

  return config
})

export default api