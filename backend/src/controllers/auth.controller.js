import * as authService from '../services/auth.service.js'

export async function register(request, response) {
  const result = await authService.register(request.validatedBody)
  response.status(201).json(result)
}

export async function login(request, response) {
  const result = await authService.login(request.validatedBody)
  response.status(200).json(result)
}
