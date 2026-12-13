import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { pool } from '../src/config/database.js'
import { ensureDemoAdmin } from '../src/services/demo-admin.service.js'

test('demo admin provisioning is environment-configurable, idempotent, and never promotes users', async () => {
  const suffix = randomUUID()
  const adminEmail = `demo-admin-${suffix}@example.test`
  const regularEmail = `demo-user-${suffix}@example.test`
  const password = randomBytes(32).toString('base64url')
  let adminId
  let regularUserId

  try {
    const firstRun = await ensureDemoAdmin({
      name: 'Temporary Demo Admin Test',
      email: adminEmail,
      password,
    })
    adminId = firstRun.id
    assert.equal(firstRun.created, true)

    const [adminRows] = await pool.execute(
      'SELECT role, virtual_credits AS balance FROM users WHERE id = ?',
      [adminId],
    )
    assert.deepEqual(adminRows, [{ role: 'admin', balance: '0.00' }])

    const secondRun = await ensureDemoAdmin({
      name: 'Temporary Demo Admin Test',
      email: adminEmail,
      password,
    })
    assert.deepEqual(secondRun, { created: false, id: adminId })

    await assert.rejects(
      ensureDemoAdmin({
        name: 'Temporary Demo Admin Test',
        email: adminEmail,
        password: randomBytes(32).toString('base64url'),
      }),
      /password does not match/,
    )

    const [regularUser] = await pool.execute(
      `INSERT INTO users (email, password_hash, display_name, role, virtual_credits)
       VALUES (?, 'integration-test-hash', 'Temporary Demo User Test', 'user', 0.00)`,
      [regularEmail],
    )
    regularUserId = regularUser.insertId
    await assert.rejects(
      ensureDemoAdmin({
        name: 'Temporary Demo User Test',
        email: regularEmail,
        password,
      }),
      /non-admin account/,
    )

    const [regularRows] = await pool.execute(
      'SELECT role FROM users WHERE id = ?',
      [regularUserId],
    )
    assert.deepEqual(regularRows, [{ role: 'user' }])
  } finally {
    if (adminId !== undefined) {
      await pool.execute('DELETE FROM users WHERE id = ?', [adminId])
    }
    if (regularUserId !== undefined) {
      await pool.execute('DELETE FROM users WHERE id = ?', [regularUserId])
    }
    await pool.end()
  }
})
