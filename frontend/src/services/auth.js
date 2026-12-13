import { api } from './api.js'

export async function login(credentials) {
  const { data } = await api.post('/auth/login', credentials)
  return data
}

export async function register(details) {
  const { data } = await api.post('/auth/register', details)
  return data
}

export async function getProfile() {
  const { data } = await api.get('/users/profile')
  return data
}

export async function updateProfile(profile) {
  const { data } = await api.put('/users/profile', profile)
  return data
}
