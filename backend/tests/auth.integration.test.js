import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { test } from 'node:test'
import { app } from '../src/app.js'
import { env } from '../src/config/env.js'
import { pool } from '../src/config/database.js'

test('registration, login, and profile workflows use the existing MySQL schema', async () => {
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  const baseUrl = `http://127.0.0.1:${address.port}`
  const email = `auth-test-${randomUUID()}@example.test`
  const updatedEmail = `updated-${email}`
  const password = 'Test-only-password-4'

  const request = async (path, { method = 'GET', body, token } = {}) => {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(body ? { 'content-type': 'application/json' } : {}),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })
    return { response, data: await response.json() }
  }

  try {
    const publicAdminRegistration = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Should Not Register', email, password, role: 'admin' },
    })
    assert.equal(publicAdminRegistration.response.status, 400)

    const registration = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Auth Test User', email, password },
    })
    assert.equal(registration.response.status, 201)
    assert.equal(registration.data.user.role, 'user')
    assert.equal(
      registration.data.user.virtualCredits,
      env.initialVirtualCredits.toFixed(2),
    )
    assert.equal('password_hash' in registration.data.user, false)
    assert.equal(typeof registration.data.accessToken, 'string')
    const registeredUserId = registration.data.user.id

    const [ledger] = await pool.execute(
      `SELECT transaction_type AS transactionType, direction, amount,
              balance_before AS balanceBefore, balance_after AS balanceAfter
       FROM credit_transactions WHERE user_id = ?`,
      [registeredUserId],
    )
    if (env.initialVirtualCredits > 0) {
      assert.equal(ledger.length, 1)
      assert.equal(ledger[0].transactionType, 'initial_credit')
      assert.equal(ledger[0].direction, 'credit')
      assert.equal(ledger[0].amount, env.initialVirtualCredits.toFixed(2))
      assert.equal(ledger[0].balanceBefore, '0.00')
      assert.equal(ledger[0].balanceAfter, env.initialVirtualCredits.toFixed(2))
    } else {
      assert.equal(ledger.length, 0)
    }

    const duplicate = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Duplicate User', email, password },
    })
    assert.equal(duplicate.response.status, 409)

    const invalidLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email, password: 'Wrong-password-4' },
    })
    assert.equal(invalidLogin.response.status, 401)

    const login = await request('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    })
    assert.equal(login.response.status, 200)
    assert.equal(login.data.user.email, email)
    assert.equal('password_hash' in login.data.user, false)

    const unauthenticatedProfile = await request('/api/users/profile')
    assert.equal(unauthenticatedProfile.response.status, 401)

    const profile = await request('/api/users/profile', {
      token: login.data.accessToken,
    })
    assert.equal(profile.response.status, 200)
    assert.equal(profile.data.user.name, 'Auth Test User')

    const updatedProfile = await request('/api/users/profile', {
      method: 'PUT',
      token: login.data.accessToken,
      body: { name: 'Updated Test User', email: updatedEmail },
    })
    assert.equal(updatedProfile.response.status, 200)
    assert.equal(updatedProfile.data.user.name, 'Updated Test User')
    assert.equal(updatedProfile.data.user.email, updatedEmail)

    const attemptedRoleUpdate = await request('/api/users/profile', {
      method: 'PUT',
      token: login.data.accessToken,
      body: { role: 'admin' },
    })
    assert.equal(attemptedRoleUpdate.response.status, 400)

    const invalidToken = await request('/api/users/profile', {
      token: `${login.data.accessToken}tampered`,
    })
    assert.equal(invalidToken.response.status, 401)
  } finally {
    try {
      const [testUsers] = await pool.execute(
        'SELECT id FROM users WHERE email IN (?, ?)',
        [email, updatedEmail],
      )
      for (const testUser of testUsers) {
        await pool.execute(
          'DELETE FROM credit_transactions WHERE user_id = ?',
          [testUser.id],
        )
        await pool.execute('DELETE FROM users WHERE id = ?', [testUser.id])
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
