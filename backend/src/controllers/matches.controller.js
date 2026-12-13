import * as matchesService from '../services/matches.service.js'

export async function listMatches(request, response) {
  response.status(200).json(await matchesService.listMatches(request.validatedQuery))
}

export async function listUpcomingMatches(request, response) {
  const result = await matchesService.listMatches(request.validatedQuery, 'upcoming')
  response.status(200).json(result)
}

export async function listCompletedMatches(request, response) {
  const result = await matchesService.listMatches(request.validatedQuery, 'completed')
  response.status(200).json(result)
}

export async function getMatch(request, response) {
  const match = await matchesService.getMatch(request.validatedParams.id)
  response.status(200).json({ match })
}

export async function createMatch(request, response) {
  const match = await matchesService.createMatch(
    request.validatedBody,
    request.user.id,
  )
  response.status(201).json({ match })
}

export async function updateMatch(request, response) {
  const match = await matchesService.updateMatch(
    request.validatedParams.id,
    request.validatedBody,
  )
  response.status(200).json({ match })
}

export async function updateMatchStatus(request, response) {
  const match = await matchesService.updateMatchStatus(
    request.validatedParams.id,
    request.validatedBody.status,
  )
  response.status(200).json({ match })
}
