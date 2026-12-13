import * as predictionsService from '../services/predictions.service.js'

export async function createPrediction(request, response) {
  const prediction = await predictionsService.createPrediction(
    request.user.id,
    request.validatedBody,
  )
  response.status(201).json({ prediction })
}

export async function getHistory(request, response) {
  const history = await predictionsService.listUserPredictions(
    request.user.id,
    request.validatedQuery,
  )
  response.status(200).json(history)
}

export async function getPrediction(request, response) {
  const prediction = await predictionsService.getUserPrediction(
    request.user.id,
    request.validatedParams.id,
  )
  response.status(200).json({ prediction })
}

export async function listAdminPredictions(request, response) {
  const predictions = await predictionsService.listAdminPredictions(
    request.validatedQuery,
  )
  response.status(200).json(predictions)
}

export async function settleMatchResult(request, response) {
  const settlement = await predictionsService.settleMatch(
    request.validatedParams.id,
    request.validatedBody.winning_team_id,
    request.validatedBody,
    request.user.id,
  )
  response.status(201).json(settlement)
}
