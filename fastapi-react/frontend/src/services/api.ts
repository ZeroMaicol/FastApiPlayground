import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.PROD
    ? '/api'
    : import.meta.env.VITE_API_URL || 'http://localhost:8000',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

let csrfTokenValue: string | null = null
let csrfRequest: Promise<void> | null = null
export function resetCsrfToken() {
  csrfTokenValue = null
}

api.interceptors.request.use(async (config) => {
  const method = config.method?.toUpperCase()

  const unsafeMethods = ['POST', 'PUT', 'PATCH', 'DELETE']


  if (!method || !unsafeMethods.includes(method)) {
    return config
  }

  if (!csrfTokenValue) {
    csrfRequest ??= api.get<{ csrf_token: string }>('/users/csrf')
      .then((response) => {
        csrfTokenValue = response.data.csrf_token
      })
      .finally(() => {
        csrfRequest = null
      })

    await csrfRequest
  }

  if (!csrfTokenValue) {
    throw new Error('CSRF token non disponibile')
  }

  config.headers.set('X-CSRF-Token', csrfTokenValue)

  return config
})

export default api