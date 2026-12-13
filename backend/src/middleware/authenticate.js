import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { pool } from '../config/database.js'
import { HttpError } from '../utils/http-error.js'

export async function authenticate(request, _response, next) {
  const authorization = request.get('authorization')
  const [scheme, token, ...extra] = authorization?.trim().split(/\s+/) ?? []

  if (scheme?.toLowerCase() !== 'bearer' || !token || extra.length > 0) {
    next(new HttpError(401, 'Authentication required'))
    return
  }

  let payload
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] })
  } catch {
    next(new HttpError(401, 'Invalid or expired token'))
    return
  }

  if (
    typeof payload !== 'object' ||
    typeof payload.sub !== 'string' ||
    !/^[1-9]\d*$/.test(payload.sub)
  ) {
    next(new HttpError(401, 'Invalid or expired token'))
    return
  }

  const [rows] = await pool.execute(
    'SELECT id, role FROM users WHERE id = ? LIMIT 1',
    [payload.sub],
  )

  if (rows.length === 0) {
    next(new HttpError(401, 'Invalid or expired token'))
    return
  }

  request.user = { id: rows[0].id, role: rows[0].role }
  next()
}
