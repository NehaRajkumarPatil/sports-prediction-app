import * as sportsService from '../services/sports.service.js'

export async function listSports(request, response) {
  response.status(200).json(await sportsService.listSports(request.validatedQuery))
}

export async function getSport(request, response) {
  const sport = await sportsService.getSport(request.validatedParams.id)
  response.status(200).json({ sport })
}

export async function createSport(request, response) {
  const sport = await sportsService.createSport(request.validatedBody)
  response.status(201).json({ sport })
}

export async function updateSport(request, response) {
  const sport = await sportsService.updateSport(
    request.validatedParams.id,
    request.validatedBody,
  )
  response.status(200).json({ sport })
}

export async function deleteSport(request, response) {
  await sportsService.deleteSport(request.validatedParams.id)
  response.status(204).end()
}
