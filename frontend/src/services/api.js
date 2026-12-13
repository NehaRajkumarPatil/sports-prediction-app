import axios from 'axios'

export const TOKEN_KEY = 'predictor_access_token'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = window.sessionStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export function getApiError(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.error) {
    return error.response.data.error
  }
  if (error?.code === 'ECONNABORTED') {
    return 'The server took too long to respond. Please try again.'
  }
  if (error?.request) {
    return 'Could not reach the server. Check your connection and try again.'
  }
  return error?.message || fallback
}
