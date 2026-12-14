
import { env } from '../config/env.js'
import { pool } from '../config/database.js'
import {
  calculatePayoutCents,
  centsToDecimal,
  decimalToCents,
  MAX_CREDIT_CENTS,
} from '../utils/credits.js'
import { HttpError } from '../utils/http-error.js'
import { throwDatabaseConstraintError } from '../utils/database-errors.js'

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

  return { page, limit, offset: (page - 1) * limit }
}

const predictionColumns = `
  p.id,
  p.user_id AS userId,
  p.match_id AS matchId,
  p.selected_team_id AS selectedTeamId,
  selected.name AS selectedTeamName,
  p.credits_used AS creditsUsed,
  p.status,
  p.created_at AS createdAt,
  p.updated_at AS updatedAt,
  m.status AS matchStatus,
  DATE_FORMAT(m.scheduled_at, '%Y-%m-%dT%H:%i:%sZ') AS scheduledAt,
  s.id AS sportId,
  s.name AS sportName,
  m.home_team_id AS homeTeamId,
  home.name AS homeTeamName,
  m.away_team_id AS awayTeamId,
  away.name AS awayTeamName,
  result.home_score AS homeScore,
  result.away_score AS awayScore,
  result.winning_team_id AS winningTeamId
`

const predictionJoins = `
  FROM predictions p
  INNER JOIN matches m ON m.id = p.match_id
  INNER JOIN sports s ON s.id = m.sport_id
  INNER JOIN teams selected ON selected.id = p.selected_team_id
  INNER JOIN teams home ON home.id = m.home_team_id
  INNER JOIN teams away ON away.id = m.away_team_id
  LEFT JOIN results result ON result.match_id = m.id
`

export async function createPrediction(userId, input) {
  const connection = await pool.getConnection()
  let transactionStarted = false

  try {
    await connection.beginTransaction()
    transactionStarted = true

    const [matches] = await connection.execute(
      `SELECT id, home_team_id AS homeTeamId, away_team_id AS awayTeamId,
              status, scheduled_at > UTC_TIMESTAMP() AS isUpcoming
       FROM matches WHERE id = ? FOR UPDATE`,
      [input.match_id],
    )

    const match = matches[0]

    if (!match) {
      throw new HttpError(404, 'Match not found')
    }

    if (match.status !== 'scheduled' || !match.isUpcoming) {
      throw new HttpError(409, 'Predictions are closed for this match')
    }

    if (
      String(match.homeTeamId) !== input.selected_team_id &&
      String(match.awayTeamId) !== input.selected_team_id
    ) {
      throw new HttpError(422, 'Selected team does not participate in this match')
    }

    const [existing] = await connection.execute(
      'SELECT id FROM predictions WHERE user_id = ? AND match_id = ? LIMIT 1',
      [userId, input.match_id],
    )

    if (existing.length > 0) {
      throw new HttpError(409, 'A prediction for this match already exists')
    }

    const [users] = await connection.execute(
      'SELECT virtual_credits AS virtualCredits FROM users WHERE id = ? FOR UPDATE',
      [userId],
    )

    if (users.length === 0) {
      throw new HttpError(401, 'Authenticated user no longer exists')
    }

    const stakeCents = decimalToCents(input.credits_used)
    const balanceBeforeCents = decimalToCents(users[0].virtualCredits)

    if (stakeCents > balanceBeforeCents) {
      throw new HttpError(409, 'Insufficient virtual credits')
    }

    const balanceAfterCents = balanceBeforeCents - stakeCents

    const [insertResult] = await connection.execute(
      `INSERT INTO predictions (user_id, match_id, selected_team_id, credits_used)
       VALUES (?, ?, ?, ?)`,
      [userId, input.match_id, input.selected_team_id, input.credits_used],
    )

    await connection.execute(
      `UPDATE users
       SET virtual_credits = virtual_credits - ?
       WHERE id = ? AND virtual_credits >= ?`,
      [input.credits_used, userId, input.credits_used],
    )

    await connection.execute(
      `INSERT INTO credit_transactions
        (user_id, prediction_id, transaction_type, direction, amount,
         balance_before, balance_after, reason)
       VALUES (?, ?, 'prediction_stake', 'debit', ?, ?, ?, 'Prediction stake')`,
      [
        userId,
        insertResult.insertId,
        input.credits_used,
        centsToDecimal(balanceBeforeCents),
        centsToDecimal(balanceAfterCents),
      ],
    )

    const prediction = await getPredictionRow(connection, insertResult.insertId)

    await connection.commit()
    transactionStarted = false

    return prediction
  } catch (error) {
    if (transactionStarted) {
      await connection.rollback()
    }

    if (error.code === 'ER_DUP_ENTRY') {
      throw new HttpError(409, 'A prediction for this match already exists')
    }

    throwDatabaseConstraintError(error, {
      missingReference: 'Match or selected team does not exist',
    })
  } finally {
    connection.release()
  }
}

export async function listUserPredictions(userId, query) {
  const filters = ['p.user_id = ?']
  const values = [userId]

  if (query.status !== undefined) {
    filters.push('p.status = ?')
    values.push(query.status)
  }

  if (query.match_id !== undefined) {
    filters.push('p.match_id = ?')
    values.push(query.match_id)
  }

  return listPredictions(filters, values, query)
}

export async function getUserPrediction(userId, predictionId) {
  const [rows] = await pool.execute(
    `SELECT ${predictionColumns} ${predictionJoins}
     WHERE p.id = ? AND p.user_id = ? LIMIT 1`,
    [predictionId, userId],
  )

  if (!rows[0]) {
    throw new HttpError(404, 'Prediction not found')
  }

  return rows[0]
}

export async function listAdminPredictions(query) {
  const filters = []
  const values = []

  if (query.status !== undefined) {
    filters.push('p.status = ?')
    values.push(query.status)
  }

  if (query.match_id !== undefined) {
    filters.push('p.match_id = ?')
    values.push(query.match_id)
  }

  if (query.user_id !== undefined) {
    filters.push('p.user_id = ?')
    values.push(query.user_id)
  }

  return listPredictions(filters, values, query, true)
}

async function listPredictions(filters, values, query, includeUser = false) {
  const where = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : ''

  const { page, limit, offset } = getSafePagination(query)

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total ${predictionJoins} ${where}`,
    values,
  )

  const userColumns = includeUser
    ? ', u.display_name AS userName, u.email AS userEmail'
    : ''

  const userJoin = includeUser
    ? 'INNER JOIN users u ON u.id = p.user_id'
    : ''

  const [items] = await pool.execute(
    `SELECT ${predictionColumns}${userColumns} ${predictionJoins}
     ${userJoin} ${where}
     ORDER BY p.created_at DESC, p.id DESC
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

async function getPredictionRow(connection, id) {
  const [rows] = await connection.execute(
    `SELECT ${predictionColumns} ${predictionJoins}
     WHERE p.id = ? LIMIT 1`,
    [id],
  )

  return rows[0]
}

export async function settleMatch(matchId, winningTeamId, scores, adminId) {
  const connection = await pool.getConnection()
  let transactionStarted = false

  try {
    await connection.beginTransaction()
    transactionStarted = true

    const [matches] = await connection.execute(
      `SELECT id, home_team_id AS homeTeamId, away_team_id AS awayTeamId,
              status, scheduled_at <= UTC_TIMESTAMP() AS hasStarted
       FROM matches WHERE id = ? FOR UPDATE`,
      [matchId],
    )

    const match = matches[0]

    if (!match) {
      throw new HttpError(404, 'Match not found')
    }

    if (match.status === 'cancelled' || match.status === 'postponed') {
      throw new HttpError(409, 'Cannot settle a cancelled or postponed match')
    }

    if (!match.hasStarted) {
      throw new HttpError(409, 'A match cannot be settled before its scheduled start')
    }

    const [existingResults] = await connection.execute(
      'SELECT id FROM results WHERE match_id = ? LIMIT 1',
      [matchId],
    )

    if (existingResults.length > 0) {
      throw new HttpError(409, 'This match has already been settled')
    }

    const homeTeamId = String(match.homeTeamId)
    const awayTeamId = String(match.awayTeamId)

    if (winningTeamId !== homeTeamId && winningTeamId !== awayTeamId) {
      throw new HttpError(422, 'Winning team must participate in this match')
    }

    const homeScoreCents = decimalToCents(scores.home_score)
    const awayScoreCents = decimalToCents(scores.away_score)

    if (
      homeScoreCents === awayScoreCents ||
      (winningTeamId === homeTeamId && homeScoreCents < awayScoreCents) ||
      (winningTeamId === awayTeamId && awayScoreCents < homeScoreCents)
    ) {
      throw new HttpError(422, 'Winning team must have the higher final score')
    }

    const [predictions] = await connection.execute(
      `SELECT id, user_id AS userId, selected_team_id AS selectedTeamId,
              credits_used AS creditsUsed
       FROM predictions
       WHERE match_id = ? AND status = 'pending'
       ORDER BY user_id, id
       FOR UPDATE`,
      [matchId],
    )

    const [resultInsert] = await connection.execute(
      `INSERT INTO results (match_id, winning_team_id, home_score, away_score, recorded_by)
       VALUES (?, ?, ?, ?, ?)`,
      [matchId, winningTeamId, scores.home_score, scores.away_score, adminId],
    )

    await connection.execute(
      `UPDATE predictions
       SET status = CASE WHEN selected_team_id = ? THEN 'won' ELSE 'lost' END
       WHERE match_id = ? AND status = 'pending'`,
      [winningTeamId, matchId],
    )

    const winners = predictions.filter(
      (prediction) => String(prediction.selectedTeamId) === winningTeamId,
    )

    const userIds = [...new Set(winners.map((prediction) => String(prediction.userId)))].sort(
      (left, right) =>
        BigInt(left) < BigInt(right) ? -1 : BigInt(left) > BigInt(right) ? 1 : 0,
    )

    const lockedUsers = new Map()

    for (const userId of userIds) {
      const [users] = await connection.execute(
        'SELECT id, virtual_credits AS virtualCredits FROM users WHERE id = ? FOR UPDATE',
        [userId],
      )

      if (users.length === 0) {
        throw new HttpError(409, 'A winning prediction has no associated user')
      }

      lockedUsers.set(
        String(users[0].id),
        decimalToCents(users[0].virtualCredits),
      )
    }

    let totalPayoutCents = 0n

    for (const winner of winners) {
      const userId = String(winner.userId)
      const balanceBeforeCents = lockedUsers.get(userId)

      const payoutCents = calculatePayoutCents(
        decimalToCents(winner.creditsUsed),
        env.predictionPayoutMultiplier,
      )

      const balanceAfterCents = balanceBeforeCents + payoutCents

      if (payoutCents <= 0n || balanceAfterCents > MAX_CREDIT_CENTS) {
        throw new HttpError(409, 'Payout exceeds the supported virtual-credit balance')
      }

      await connection.execute(
        'UPDATE users SET virtual_credits = ? WHERE id = ?',
        [centsToDecimal(balanceAfterCents), userId],
      )

      await connection.execute(
        `INSERT INTO credit_transactions
          (user_id, prediction_id, performed_by_user_id, transaction_type, direction,
           amount, balance_before, balance_after, reason)
         VALUES (?, ?, ?, 'prediction_payout', 'credit', ?, ?, ?, 'Winning prediction payout')`,
        [
          userId,
          winner.id,
          adminId,
          centsToDecimal(payoutCents),
          centsToDecimal(balanceBeforeCents),
          centsToDecimal(balanceAfterCents),
        ],
      )

      lockedUsers.set(userId, balanceAfterCents)
      totalPayoutCents += payoutCents
    }

    await connection.execute(
      "UPDATE matches SET status = 'completed' WHERE id = ?",
      [matchId],
    )

    const [resultRows] = await connection.execute(
      `SELECT id, match_id AS matchId, winning_team_id AS winningTeamId,
              home_score AS homeScore, away_score AS awayScore,
              recorded_by AS recordedBy, finalized_at AS finalizedAt
       FROM results WHERE id = ?`,
      [resultInsert.insertId],
    )

    await connection.commit()
    transactionStarted = false

    return {
      result: resultRows[0],
      settlement: {
        predictionsSettled: predictions.length,
        winningPredictions: winners.length,
        payoutMultiplier: env.predictionPayoutMultiplier,
        totalPayout: centsToDecimal(totalPayoutCents),
      },
    }
  } catch (error) {
    if (transactionStarted) {
      await connection.rollback()
    }

    if (error.code === 'ER_DUP_ENTRY') {
      throw new HttpError(409, 'This match has already been settled')
    }

    throwDatabaseConstraintError(error, {
      missingReference: 'Match, winning team, or admin does not exist',
    })
  } finally {
    connection.release()
  }
}
