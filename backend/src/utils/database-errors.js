import { HttpError } from './http-error.js'

export function throwDatabaseConstraintError(
  error,
  {
    duplicate = 'A record with these values already exists',
    referenced = 'This record is still in use',
    missingReference = 'A referenced record does not exist',
  } = {},
) {
  if (error.code === 'ER_DUP_ENTRY') {
    throw new HttpError(409, duplicate)
  }
  if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_ROW_IS_REFERENCED') {
    throw new HttpError(409, referenced)
  }
  if (
    error.code === 'ER_NO_REFERENCED_ROW_2' ||
    error.code === 'ER_NO_REFERENCED_ROW'
  ) {
    throw new HttpError(422, missingReference)
  }
  throw error
}
