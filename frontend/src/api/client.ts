import axios from 'axios'
import { useAuthStore } from '../store/auth'

const client = axios.create({ baseURL: '/api' })

// Inject token as query param on GET/DELETE requests (no body available)
client.interceptors.request.use((config) => {
  if (config.method === 'get' || config.method === 'delete') {
    const token = useAuthStore.getState().token
    if (token) {
      config.params = { ...config.params, token }
    }
  }
  return config
})

client.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      useAuthStore.getState().logout()
    }
    return Promise.reject(err)
  }
)

export default client
