import { api } from './api.js'

export async function getDashboardStats() {
  const { data } = await api.get('/admin/dashboard/stats')
  return data.stats
}

export async function listUsers(params = {}) {
  const { data } = await api.get('/admin/users', { params })
  return data
}

export async function adjustUserCredits(userId, adjustment) {
  const { data } = await api.post(`/admin/users/${userId}/credits`, adjustment)
  return data
}

export async function listSports(params = {}) {
  const { data } = await api.get('/sports', { params })
  return data
}

export async function createSport(sport) {
  const { data } = await api.post('/admin/sports', sport)
  return data.sport
}

export async function updateSport(id, sport) {
  const { data } = await api.put(`/admin/sports/${id}`, sport)
  return data.sport
}

export async function deleteSport(id) {
  await api.delete(`/admin/sports/${id}`)
}

export async function listTeams(params = {}) {
  const { data } = await api.get('/teams', { params })
  return data
}

export async function createTeam(team) {
  const { data } = await api.post('/admin/teams', team)
  return data.team
}

export async function updateTeam(id, team) {
  const { data } = await api.put(`/admin/teams/${id}`, team)
  return data.team
}

export async function deleteTeam(id) {
  await api.delete(`/admin/teams/${id}`)
}

export async function listMatches(params = {}) {
  const { data } = await api.get('/matches', { params })
  return data
}

export async function listUpcomingMatches(params = {}) {
  const { data } = await api.get('/matches/upcoming', { params })
  return data
}

export async function listCompletedMatches(params = {}) {
  const { data } = await api.get('/matches/completed', { params })
  return data
}

export async function getMatch(id) {
  const { data } = await api.get(`/matches/${id}`)
  return data.match
}

export async function createMatch(match) {
  const { data } = await api.post('/admin/matches', match)
  return data.match
}

export async function updateMatch(id, match) {
  const { data } = await api.put(`/admin/matches/${id}`, match)
  return data.match
}

export async function updateMatchStatus(id, status) {
  const { data } = await api.put(`/admin/matches/${id}/status`, { status })
  return data.match
}

export async function settleMatch(id, result) {
  const { data } = await api.post(`/admin/matches/${id}/result`, result)
  return data
}

export async function listPredictions(params = {}) {
  const { data } = await api.get('/admin/predictions', { params })
  return data
}
