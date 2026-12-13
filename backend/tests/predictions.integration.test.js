import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import jwt from 'jsonwebtoken'
import { test } from 'node:test'
import { app } from '../src/app.js'
import { pool } from '../src/config/database.js'
import { env } from '../src/config/env.js'

test('predictions debit atomically and match settlement pays winners once', async () => {
  const suffix = randomUUID()
  const sportSlug = `prediction-test-${suffix}`
  const emails = {
    admin: `prediction-admin-${suffix}@example.test`,
    correct: `prediction-correct-${suffix}@example.test`,
    incorrect: `prediction-incorrect-${suffix}@example.test`,
    concurrent: `prediction-concurrent-${suffix}@example.test`,
  }
  const userIds = {}
  let sportId
  let matchId
  let concurrentMatchIds = []
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const baseUrl = `http://127.0.0.1:${server.address().port}`

  const request = async (path, { method = 'GET', body, token } = {}) => {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(body ? { 'content-type': 'application/json' } : {}),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })
    return {
      response,
      data: response.status === 204 ? null : await response.json(),
    }
  }

  const tokenFor = (id) =>
    jwt.sign({}, env.jwtSecret, {
      algorithm: 'HS256',
      expiresIn: '5m',
      subject: String(id),
    })

  const createTestUser = async (email, role, balance) => {
    const [result] = await pool.execute(
      `INSERT INTO users (email, password_hash, display_name, role, virtual_credits)
       VALUES (?, 'test-only-not-a-password-hash', 'Prediction Integration User', ?, ?)`,
      [email, role, balance],
    )
    if (balance > 0) {
      await pool.execute(
        `INSERT INTO credit_transactions
          (user_id, transaction_type, direction, amount, balance_before, balance_after, reason)
         VALUES (?, 'initial_credit', 'credit', ?, 0.00, ?, 'Integration test fixture')`,
        [result.insertId, balance, balance],
      )
    }
    return result.insertId
  }

  const createTestMatch = async (homeTeamId, awayTeamId, startOffsetHours) => {
    const scheduledAt = new Date(Date.now() + startOffsetHours * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 19)
      .replace('T', ' ')
    const [result] = await pool.execute(
      `INSERT INTO matches
        (sport_id, home_team_id, away_team_id, scheduled_at, status, created_by)
       VALUES (?, ?, ?, ?, 'scheduled', ?)`,
      [sportId, homeTeamId, awayTeamId, scheduledAt, userIds.admin],
    )
    return result.insertId
  }

  try {
    userIds.admin = await createTestUser(emails.admin, 'admin', '0.00')
    userIds.correct = await createTestUser(emails.correct, 'user', '100.00')
    userIds.incorrect = await createTestUser(emails.incorrect, 'user', '100.00')
    userIds.concurrent = await createTestUser(emails.concurrent, 'user', '1000.00')

    const [sportResult] = await pool.execute(
      `INSERT INTO sports (name, slug, description)
       VALUES (?, ?, 'Prediction integration test')`,
      [`Prediction Test ${suffix}`, sportSlug],
    )
    sportId = sportResult.insertId
    const teamIds = []
    for (const [name, shortName] of [
      [`Home ${suffix}`, `H${suffix.slice(0, 7)}`],
      [`Away ${suffix}`, `A${suffix.slice(0, 7)}`],
      [`Other ${suffix}`, `O${suffix.slice(0, 7)}`],
    ]) {
      const [teamResult] = await pool.execute(
        `INSERT INTO teams (sport_id, name, short_name)
         VALUES (?, ?, ?)`,
        [sportId, name, shortName],
      )
      teamIds.push(teamResult.insertId)
    }
    const [homeTeamId, awayTeamId, otherTeamId] = teamIds
    matchId = await createTestMatch(homeTeamId, awayTeamId, 2)
    concurrentMatchIds = [
      await createTestMatch(homeTeamId, awayTeamId, 3),
      await createTestMatch(homeTeamId, awayTeamId, 4),
    ]

    const adminToken = tokenFor(userIds.admin)
    const correctToken = tokenFor(userIds.correct)
    const incorrectToken = tokenFor(userIds.incorrect)
    const concurrentToken = tokenFor(userIds.concurrent)

    const unauthenticated = await request('/api/predictions', {
      method: 'POST',
      body: { match_id: matchId, selected_team_id: homeTeamId, credits_used: 20 },
    })
    assert.equal(unauthenticated.response.status, 401)

    const invalidTeam = await request('/api/predictions', {
      method: 'POST',
      token: correctToken,
      body: { match_id: matchId, selected_team_id: otherTeamId, credits_used: 20 },
    })
    assert.equal(invalidTeam.response.status, 422)

    const insufficient = await request('/api/predictions', {
      method: 'POST',
      token: incorrectToken,
      body: { match_id: matchId, selected_team_id: awayTeamId, credits_used: 101 },
    })
    assert.equal(insufficient.response.status, 409)

    const correctPrediction = await request('/api/predictions', {
      method: 'POST',
      token: correctToken,
      body: { match_id: matchId, selected_team_id: homeTeamId, credits_used: 20 },
    })
    assert.equal(correctPrediction.response.status, 201)
    const correctPredictionId = correctPrediction.data.prediction.id
    assert.equal(correctPrediction.data.prediction.status, 'pending')
    assert.equal(correctPrediction.data.prediction.creditsUsed, '20.00')

    const duplicate = await request('/api/predictions', {
      method: 'POST',
      token: correctToken,
      body: { match_id: matchId, selected_team_id: awayTeamId, credits_used: 5 },
    })
    assert.equal(duplicate.response.status, 409)

    const incorrectPrediction = await request('/api/predictions', {
      method: 'POST',
      token: incorrectToken,
      body: { match_id: matchId, selected_team_id: awayTeamId, credits_used: 10 },
    })
    assert.equal(incorrectPrediction.response.status, 201)

    const history = await request('/api/predictions/history?page=1&limit=10', {
      token: correctToken,
    })
    assert.equal(history.response.status, 200)
    assert.equal(history.data.items.length, 1)
    assert.equal(history.data.items[0].homeTeamName, `Home ${suffix}`)

    const detail = await request(`/api/predictions/${correctPredictionId}`, {
      token: correctToken,
    })
    assert.equal(detail.response.status, 200)
    assert.equal(detail.data.prediction.selectedTeamId, homeTeamId)

    const privateDetail = await request(`/api/predictions/${correctPredictionId}`, {
      token: incorrectToken,
    })
    assert.equal(privateDetail.response.status, 404)

    const adminPredictions = await request(`/api/admin/predictions?match_id=${matchId}`, {
      token: adminToken,
    })
    assert.equal(adminPredictions.response.status, 200)
    assert.equal(adminPredictions.data.items.length, 2)

    const forbiddenAdminList = await request('/api/admin/predictions', {
      token: correctToken,
    })
    assert.equal(forbiddenAdminList.response.status, 403)

    const concurrentResponses = await Promise.all(
      concurrentMatchIds.map((concurrentMatchId) =>
        request('/api/predictions', {
          method: 'POST',
          token: concurrentToken,
          body: {
            match_id: concurrentMatchId,
            selected_team_id: homeTeamId,
            credits_used: 750,
          },
        }),
      ),
    )
    assert.deepEqual(
      concurrentResponses.map((result) => result.response.status).sort(),
      [201, 409],
    )
    const [concurrentBalance] = await pool.execute(
      'SELECT virtual_credits AS balance FROM users WHERE id = ?',
      [userIds.concurrent],
    )
    assert.equal(concurrentBalance[0].balance, '250.00')

    await pool.execute(
      `UPDATE matches
       SET scheduled_at = DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 HOUR), status = 'live'
       WHERE id = ?`,
      [matchId],
    )

    const invalidWinner = await request(`/api/admin/matches/${matchId}/result`, {
      method: 'POST',
      token: adminToken,
      body: { winning_team_id: otherTeamId, home_score: 2, away_score: 1 },
    })
    assert.equal(invalidWinner.response.status, 422)

    const mismatchedScore = await request(`/api/admin/matches/${matchId}/result`, {
      method: 'POST',
      token: adminToken,
      body: { winning_team_id: homeTeamId, home_score: 1, away_score: 2 },
    })
    assert.equal(mismatchedScore.response.status, 422)

    const settlementAttempts = await Promise.all(
      Array.from({ length: 2 }, () =>
        request(`/api/admin/matches/${matchId}/result`, {
          method: 'POST',
          token: adminToken,
          body: { winning_team_id: homeTeamId, home_score: 2, away_score: 1 },
        }),
      ),
    )
    assert.deepEqual(
      settlementAttempts.map((attempt) => attempt.response.status).sort(),
      [201, 409],
    )
    const settlement = settlementAttempts.find(
      (attempt) => attempt.response.status === 201,
    )
    assert.equal(settlement.response.status, 201)
    assert.equal(settlement.data.settlement.predictionsSettled, 2)
    assert.equal(settlement.data.settlement.winningPredictions, 1)
    assert.equal(settlement.data.settlement.totalPayout, '40.00')

    const completedHistory = await request('/api/predictions/history', {
      token: correctToken,
    })
    assert.equal(completedHistory.data.items[0].status, 'won')
    const incorrectHistory = await request('/api/predictions/history', {
      token: incorrectToken,
    })
    assert.equal(incorrectHistory.data.items[0].status, 'lost')

    const duplicateSettlement = await request(
      `/api/admin/matches/${matchId}/result`,
      {
        method: 'POST',
        token: adminToken,
        body: { winning_team_id: homeTeamId, home_score: 2, away_score: 1 },
      },
    )
    assert.equal(duplicateSettlement.response.status, 409)

    const [balances] = await pool.execute(
      'SELECT email, virtual_credits AS balance FROM users WHERE id IN (?, ?) ORDER BY email',
      [userIds.correct, userIds.incorrect],
    )
    assert.deepEqual(
      balances.map((row) => row.balance),
      ['120.00', '90.00'],
    )

    const [correctLedger] = await pool.execute(
      `SELECT transaction_type AS transactionType, direction, amount
       FROM credit_transactions WHERE user_id = ? ORDER BY id`,
      [userIds.correct],
    )
    assert.deepEqual(
      correctLedger.map((row) => row.transactionType),
      ['initial_credit', 'prediction_stake', 'prediction_payout'],
    )
    assert.equal(correctLedger[1].direction, 'debit')
    assert.equal(correctLedger[1].amount, '20.00')

    const [incorrectPayouts] = await pool.execute(
      `SELECT COUNT(*) AS count FROM credit_transactions
       WHERE user_id = ? AND transaction_type = 'prediction_payout'`,
      [userIds.incorrect],
    )
    assert.equal(incorrectPayouts[0].count, 0)

    const [payouts] = await pool.execute(
      `SELECT COUNT(*) AS count, SUM(amount) AS total
       FROM credit_transactions
       WHERE prediction_id = ? AND transaction_type = 'prediction_payout'`,
      [correctPredictionId],
    )
    assert.equal(payouts[0].count, 1)
    assert.equal(payouts[0].total, '40.00')
  } finally {
    try {
      const testUserIds = Object.values(userIds).filter((id) => id !== undefined)
      if (testUserIds.length > 0) {
        const placeholders = testUserIds.map(() => '?').join(', ')
        await pool.execute(
          `DELETE FROM credit_transactions WHERE user_id IN (${placeholders})`,
          testUserIds,
        )
      }

      if (sportId !== undefined) {
        const [matches] = await pool.execute(
          'SELECT id FROM matches WHERE sport_id = ?',
          [sportId],
        )
        for (const match of matches) {
          await pool.execute('DELETE FROM results WHERE match_id = ?', [match.id])
          await pool.execute(
            'DELETE FROM credit_transactions WHERE prediction_id IN (SELECT id FROM predictions WHERE match_id = ?)',
            [match.id],
          )
          await pool.execute('DELETE FROM predictions WHERE match_id = ?', [match.id])
          await pool.execute('DELETE FROM matches WHERE id = ?', [match.id])
        }
        await pool.execute('DELETE FROM teams WHERE sport_id = ?', [sportId])
        await pool.execute('DELETE FROM sports WHERE id = ?', [sportId])
      }

      for (const userId of testUserIds) {
        await pool.execute('DELETE FROM users WHERE id = ?', [userId])
      }
    } finally {
      await Promise.all([
        new Promise((resolve, reject) => {
          server.close((error) => (error ? reject(error) : resolve()))
        }),
        pool.end(),
      ])
    }
  }
})
