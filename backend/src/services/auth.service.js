import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { pool } from '../config/database.js'
import { HttpError } from '../utils/http-error.js'

const bcryptRounds = 12
let dummyPasswordHash

const safeUserColumns = `
  id,
  email,
  display_name AS name,
  role,
  virtual_credits AS virtualCredits,
  created_at AS createdAt,
  updated_at AS updatedAt
`

function createAccessToken(user) {
  return jwt.sign({}, env.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: env.jwtExpiresIn,
    subject: String(user.id),
  })
}

async function findUserById(connection, userId) {
  const [rows] = await connection.execute(
    `SELECT ${safeUserColumns} FROM users WHERE id = ? LIMIT 1`,
    [userId],
  )
  return rows[0]
}

export async function register({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, bcryptRounds)
  const connection = await pool.getConnection()
  let transactionStarted = false

  try {
    await connection.beginTransaction()
    transactionStarted = true

    const [existingUsers] = await connection.execute(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      [email],
    )
    if (existingUsers.length > 0) {
      throw new HttpError(409, 'An account with this email already exists')
    }

    const [insertResult] = await connection.execute(
      `INSERT INTO users (email, password_hash, display_name, role, virtual_credits)
       VALUES (?, ?, ?, 'user', 0.00)`,
      [email, passwordHash, name],
    )
    const userId = insertResult.insertId
    const initialCredits = env.initialVirtualCredits

    if (initialCredits > 0) {
      await connection.execute(
        'UPDATE users SET virtual_credits = virtual_credits + ? WHERE id = ?',
        [initialCredits, userId],
      )
      await connection.execute(
        `INSERT INTO credit_transactions
          (user_id, transaction_type, direction, amount, balance_before, balance_after, reason)
         VALUES (?, 'initial_credit', 'credit', ?, 0.00, ?, 'Initial virtual credit allocation')`,
        [userId, initialCredits, initialCredits],
      )
    }

    const user = await findUserById(connection, userId)
    await connection.commit()
    transactionStarted = false

    return { user, accessToken: createAccessToken(user) }
  } catch (error) {
    if (transactionStarted) {
      await connection.rollback()
    }
    if (error.code === 'ER_DUP_ENTRY') {
      throw new HttpError(409, 'An account with this email already exists')
    }
    throw error
  } finally {
    connection.release()
  }
}

export async function login({ email, password }) {
  const [rows] = await pool.execute(
    `SELECT id, email, password_hash, display_name AS name, role,
            virtual_credits AS virtualCredits, created_at AS createdAt,
            updated_at AS updatedAt
     FROM users WHERE email = ? LIMIT 1`,
    [email],
  )
  const user = rows[0]

  if (!user) {
    dummyPasswordHash ??= await bcrypt.hash('invalid-login-attempt', bcryptRounds)
  }
  const passwordMatches = await bcrypt.compare(
    password,
    user?.password_hash ?? dummyPasswordHash,
  )

  if (!user || !passwordMatches) {
    throw new HttpError(401, 'Invalid email or password')
  }

  const { password_hash: _passwordHash, ...safeUser } = user
  return { user: safeUser, accessToken: createAccessToken(safeUser) }
}

export async function getProfile(userId) {
  const user = await findUserById(pool, userId)
  if (!user) {
    throw new HttpError(404, 'User not found')
  }
  return user
}

export async function updateProfile(userId, profile) {
  const updates = []
  const values = []

  if (profile.name !== undefined) {
    updates.push('display_name = ?')
    values.push(profile.name)
  }
  if (profile.email !== undefined) {
    updates.push('email = ?')
    values.push(profile.email)
  }

  values.push(userId)
  try {
    await pool.execute(
      `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
      values,
    )
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw new HttpError(409, 'An account with this email already exists')
    }
    throw error
  }

  return getProfile(userId)
}
