import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import jwt from 'jsonwebtoken'
import { test } from 'node:test'
import { app } from '../src/app.js'
import { pool } from '../src/config/database.js'
import { env } from '../src/config/env.js'

test('admin dashboard, user list, and virtual-credit adjustments require admin and preserve ledger', async () => {
  const suffix = randomUUID()
  const adminEmail = `admin-dashboard-${suffix}@example.test`
  const userEmail = `admin-dashboard-user-${suffix}@example.test`
  let adminId
  let userId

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

  const makeToken = (id) =>
    jwt.sign({}, env.jwtSecret, {
      algorithm: 'HS256',
      expiresIn: '5m',
      subject: String(id),
    })

  try {
    const [adminResult] = await pool.execute(
      `INSERT INTO users (email, password_hash, display_name, role, virtual_credits)
       VALUES (?, 'test-only-not-a-password-hash', 'Admin Dashboard Test', 'admin', 0.00)`,
      [adminEmail],
    )
    adminId = adminResult.insertId
    const [userResult] = await pool.execute(
      `INSERT INTO users (email, password_hash, display_name, role, virtual_credits)
       VALUES (?, 'test-only-not-a-password-hash', 'Admin Dashboard Fixture', 'user', 25.00)`,
      [userEmail],
    )
    userId = userResult.insertId
    await pool.execute(
      `INSERT INTO credit_transactions
        (user_id, transaction_type, direction, amount, balance_before, balance_after, reason)
       VALUES (?, 'initial_credit', 'credit', 25.00, 0.00, 25.00, 'Integration fixture')`,
      [userId],
    )

    const adminToken = makeToken(adminId)
    const userToken = makeToken(userId)

    assert.equal(
      (await request('/api/admin/dashboard/stats')).response.status,
      401,
    )
    assert.equal(
      (await request('/api/admin/dashboard/stats', { token: userToken })).response.status,
      403,
    )
    assert.equal(
      (await request('/api/admin/users', { token: userToken })).response.status,
      403,
    )

    const stats = await request('/api/admin/dashboard/stats', { token: adminToken })
    assert.equal(stats.response.status, 200)
    for (const key of [
      'totalUsers',
      'totalSports',
      'totalTeams',
      'totalMatches',
      'upcomingMatches',
      'completedMatches',
      'totalPredictions',
    ]) {
      assert.equal(Number.isInteger(stats.data.stats[key]), true, `${key} should be numeric`)
    }
    assert.ok(stats.data.stats.totalUsers >= 1)

    const users = await request(
      `/api/admin/users?page=1&limit=5&role=user&search=${encodeURIComponent(suffix)}`,
      { token: adminToken },
    )
    assert.equal(users.response.status, 200)
    assert.equal(users.data.pagination.total, 1)
    assert.equal(users.data.items[0].email, userEmail)
    assert.equal('password_hash' in users.data.items[0], false)

    const credit = await request(`/api/admin/users/${userId}/credits`, {
      method: 'POST',
      token: adminToken,
      body: { direction: 'credit', amount: '12.35', reason: 'Approved test grant' },
    })
    assert.equal(credit.response.status, 201)
    assert.equal(credit.data.user.virtualCredits, '37.35')
    assert.equal(credit.data.transaction.transactionType, 'admin_adjustment')
    assert.equal(credit.data.transaction.direction, 'credit')
    assert.equal(credit.data.transaction.amount, '12.35')

    const debit = await request(`/api/admin/users/${userId}/credits`, {
      method: 'POST',
      token: adminToken,
      body: { direction: 'debit', amount: '7.35', reason: 'Approved test correction' },
    })
    assert.equal(debit.response.status, 201)
    assert.equal(debit.data.user.virtualCredits, '30.00')
    assert.equal(debit.data.transaction.balanceBefore, '37.35')
    assert.equal(debit.data.transaction.balanceAfter, '30.00')

    const insufficient = await request(`/api/admin/users/${userId}/credits`, {
      method: 'POST',
      token: adminToken,
      body: { direction: 'debit', amount: '30.01', reason: 'Too large test debit' },
    })
    assert.equal(insufficient.response.status, 409)

    const invalidAdjustment = await request(`/api/admin/users/${userId}/credits`, {
      method: 'POST',
      token: adminToken,
      body: { direction: 'credit', amount: 0, reason: 'Invalid' },
    })
    assert.equal(invalidAdjustment.response.status, 400)

    const missingUser = await request('/api/admin/users/999999999/credits', {
      method: 'POST',
      token: adminToken,
      body: { direction: 'credit', amount: 1, reason: 'Missing user test' },
    })
    assert.equal(missingUser.response.status, 404)

    const [balanceRows] = await pool.execute(
      'SELECT virtual_credits AS balance FROM users WHERE id = ?',
      [userId],
    )
    assert.equal(balanceRows[0].balance, '30.00')
    const [ledgerRows] = await pool.execute(
      `SELECT direction, amount, balance_before AS balanceBefore,
              balance_after AS balanceAfter
       FROM credit_transactions
       WHERE user_id = ? AND transaction_type = 'admin_adjustment'
       ORDER BY id`,
      [userId],
    )
    assert.deepEqual(ledgerRows, [
      { direction: 'credit', amount: '12.35', balanceBefore: '25.00', balanceAfter: '37.35' },
      { direction: 'debit', amount: '7.35', balanceBefore: '37.35', balanceAfter: '30.00' },
    ])
  } finally {
    try {
      if (userId !== undefined) {
        await pool.execute('DELETE FROM credit_transactions WHERE user_id = ?', [userId])
        await pool.execute('DELETE FROM users WHERE id = ?', [userId])
      }
      if (adminId !== undefined) {
        await pool.execute('DELETE FROM users WHERE id = ?', [adminId])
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
