import * as authService from '../services/auth.service.js'

export async function getProfile(request, response) {
  const user = await authService.getProfile(request.user.id)
  response.status(200).json({ user })
}

export async function updateProfile(request, response) {
  const user = await authService.updateProfile(
    request.user.id,
    request.validatedBody,
  )
  response.status(200).json({ user })
}
