import { HttpError } from '../utils/http-error.js'

export function validate(schema) {
  return (request, _response, next) => {
    validateSource(schema, request, 'body', 'validatedBody', next)
  }
}

export function validateQuery(schema) {
  return (request, _response, next) => {
    validateSource(schema, request, 'query', 'validatedQuery', next)
  }
}

export function validateParams(schema) {
  return (request, _response, next) => {
    validateSource(schema, request, 'params', 'validatedParams', next)
  }
}

function validateSource(schema, request, source, target, next) {
  const result = schema.safeParse(request[source])

  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }))
    next(new HttpError(400, 'Validation failed', details))
    return
  }

  request[target] = result.data
  next()
}
