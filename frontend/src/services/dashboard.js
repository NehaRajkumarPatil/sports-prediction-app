import { api } from './api.js'

export async function getSports() {
  const { data } = await api.get('/sports', {
    params: { isActive: true, page: 1, limit: 100 },
  })
  return data
}

export async function getUpcomingMatches(sportId) {
  const { data } = await api.get('/matches/upcoming', {
    params: { page: 1, limit: 8, ...(sportId ? { sportId } : {}) },
  })
  return data
}

export async function getCompletedMatches(page = 1, limit = 12) {
  const { data } = await api.get('/matches/completed', {
    params: { page, limit },
  })
  return data
}

export async function getMatchDetails(matchId) {
  const { data } = await api.get(`/matches/${matchId}`)
  return data
}

export async function getPredictionHistory() {
  const { data } = await api.get('/predictions/history', {
    params: { page: 1, limit: 20 },
  })
  return data
}

export async function createPrediction(prediction) {
  const { data } = await api.post('/predictions', prediction)
  return data
}
