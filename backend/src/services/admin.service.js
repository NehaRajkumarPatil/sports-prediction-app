
import { pool } from '../config/database.js'
import { HttpError } from '../utils/http-error.js'
import {
  centsToDecimal,
  decimalToCents,
  MAX_CREDIT_CENTS,
} from '../utils/credits.js'

function getSafePagination(query) {
  const parsedPage = Number(query.page)
  const parsedLimit = Number(query.limit)

  const page =
    Number.isSafeInteger(parsedPage) && parsedPage > 0
      ? parsedPage
      : 1

  const limit =
    Number.isSafeInteger(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, 100)
      : 10

  return {
    page,
    limit,
    offset: (page - 1) * limit,
  }
}

const adminUserColumns = `
  id,
  email,
  display_name AS name,
  role,
  virtual_credits AS virtualCredits,
  created_at AS createdAt,
  updated_at AS updatedAt
`

export async function getDashboardStats() {
  const [rows] = await pool.execute(`
    SELECT
      (SELECT COUNT(*) FROM users WHERE role = 'user') AS totalUsers,
      (SELECT COUNT(*) FROM sports) AS totalSports,
      (SELECT COUNT(*) FROM teams) AS totalTeams,
      (SELECT COUNT(*) FROM matches) AS totalMatches,
      (SELECT COUNT(*) FROM matches
       WHERE status = 'scheduled' AND scheduled_at >= UTC_TIMESTAMP()) AS upcomingMatches,
      (SELECT COUNT(*) FROM matches WHERE status = 'completed') AS completedMatches,
      (SELECT COUNT(*) FROM predictions) AS totalPredictions
  `)

  return Object.fromEntries(
    Object.entries(rows[0]).map(([key, value]) => [key, Number(value)]),
  )
}

export async function listUsers(query) {
  const filters = []
  const values = []

  if (query.role !== undefined) {
    filters.push('role = ?')
    values.push(query.role)
  }

  if (query.search) {
    filters.push('(display_name LIKE ? OR email LIKE ?)')
    const searchTerm = `%${query.search}%`
    values.push(searchTerm, searchTerm)
  }

  const where = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : ''
  const { page, limit, offset } = getSafePagination(query)

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total FROM users ${where}`,
    values,
  )

  const [items] = await pool.execute(
    `SELECT ${adminUserColumns} FROM users ${where}
     ORDER BY created_at DESC, id DESC
     LIMIT ${limit} OFFSET ${offset}`,
    values,
  )

  const total = Number(countRows[0].total)

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}

export async function adjustUserCredits(userId, adminId, adjustment) {
  const connection = await pool.getConnection()
  let transactionStarted = false

  try {
    await connection.beginTransaction()
    transactionStarted = true

    const [users] = await connection.execute(
      `SELECT id, virtual_credits AS virtualCredits
       FROM users WHERE id = ? FOR UPDATE`,
      [userId],
    )

    if (users.length === 0) {
      throw new HttpError(404, 'User not found')
    }

    const amountCents = decimalToCents(adjustment.amount)
    const balanceBeforeCents = decimalToCents(users[0].virtualCredits)

    const balanceAfterCents =
      adjustment.direction === 'credit'
        ? balanceBeforeCents + amountCents
        : balanceBeforeCents - amountCents

    if (balanceAfterCents < 0n) {
      throw new HttpError(
        409,
        'Adjustment exceeds the user’s available virtual credits',
      )
    }

    if (balanceAfterCents > MAX_CREDIT_CENTS) {
      throw new HttpError(
        409,
        'Adjustment exceeds the supported virtual-credit balance',
      )
    }

    await connection.execute(
      'UPDATE users SET virtual_credits = ? WHERE id = ?',
      [centsToDecimal(balanceAfterCents), userId],
    )

    const [ledgerResult] = await connection.execute(
      `INSERT INTO credit_transactions
        (user_id, performed_by_user_id, transaction_type, direction, amount,
         balance_before, balance_after, reason)
       VALUES (?, ?, 'admin_adjustment', ?, ?, ?, ?, ?)`,
      [
        userId,
        adminId,
        adjustment.direction,
        adjustment.amount,
        centsToDecimal(balanceBeforeCents),
        centsToDecimal(balanceAfterCents),
        adjustment.reason,
      ],
    )

    const [updatedUsers] = await connection.execute(
      `SELECT ${adminUserColumns} FROM users WHERE id = ? LIMIT 1`,
      [userId],
    )

    const [ledgerRows] = await connection.execute(
      `SELECT id, transaction_type AS transactionType, direction, amount,
              balance_before AS balanceBefore, balance_after AS balanceAfter,
              reason, performed_by_user_id AS performedByUserId, created_at AS createdAt
       FROM credit_transactions WHERE id = ? LIMIT 1`,
      [ledgerResult.insertId],
    )

    await connection.commit()
    transactionStarted = false

    return {
      user: updatedUsers[0],
      transaction: ledgerRows[0],
    }
  } catch (error) {
    if (transactionStarted) {
      await connection.rollback()
    }

    throw error
  } finally {
    connection.release()
  }
}
