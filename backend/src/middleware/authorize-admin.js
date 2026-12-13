import { HttpError } from '../utils/http-error.js'

export function authorizeAdmin(request, _response, next) {
  if (request.user?.role !== 'admin') {
    next(new HttpError(403, 'Administrator access required'))
    return
  }

  next()
}
