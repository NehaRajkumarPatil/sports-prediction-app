import * as adminService from '../services/admin.service.js'

export async function getDashboardStats(_request, response) {
  response.status(200).json({ stats: await adminService.getDashboardStats() })
}

export async function listUsers(request, response) {
  response.status(200).json(await adminService.listUsers(request.validatedQuery))
}

export async function adjustUserCredits(request, response) {
  const result = await adminService.adjustUserCredits(
    request.validatedParams.id,
    request.user.id,
    request.validatedBody,
  )
  response.status(201).json(result)
}
