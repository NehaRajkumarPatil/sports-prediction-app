import * as teamsService from '../services/teams.service.js'

export async function listTeams(request, response) {
  response.status(200).json(await teamsService.listTeams(request.validatedQuery))
}

export async function getTeam(request, response) {
  const team = await teamsService.getTeam(request.validatedParams.id)
  response.status(200).json({ team })
}

export async function createTeam(request, response) {
  const team = await teamsService.createTeam(request.validatedBody)
  response.status(201).json({ team })
}

export async function updateTeam(request, response) {
  const team = await teamsService.updateTeam(
    request.validatedParams.id,
    request.validatedBody,
  )
  response.status(200).json({ team })
}

export async function deleteTeam(request, response) {
  await teamsService.deleteTeam(request.validatedParams.id)
  response.status(204).end()
}
