import { HttpError } from '../utils/http-error.js'

export function errorHandler(error, _request, response, next) {
  if (response.headersSent) {
    next(error)
    return
  }

  const statusCode =
    error instanceof HttpError
      ? error.statusCode
      : error.type === 'entity.parse.failed'
        ? 400
        : error.type === 'entity.too.large'
          ? 413
          : 500

  if (statusCode >= 500) {
    console.error(error)
  }

  const publicMessage =
    error instanceof HttpError
      ? error.message
      : error.type === 'entity.parse.failed'
        ? 'Invalid JSON body'
        : error.type === 'entity.too.large'
          ? 'Request body too large'
          : 'Internal server error'

  response.status(statusCode).json({
    error: publicMessage,
    ...(error instanceof HttpError && error.details
      ? { details: error.details }
      : {}),
  })
}
