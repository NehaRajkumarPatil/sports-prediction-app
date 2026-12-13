import assert from 'node:assert/strict'
import { test } from 'node:test'
import { authorizeAdmin } from '../src/middleware/authorize-admin.js'

test('admin authorization rejects a regular user and permits an admin', async () => {
  const invoke = (role) =>
    new Promise((resolve) => {
      authorizeAdmin({ user: { role } }, {}, (error) => resolve(error))
    })

  const userError = await invoke('user')
  assert.equal(userError.statusCode, 403)
  assert.equal(userError.message, 'Administrator access required')
  assert.equal(await invoke('admin'), undefined)
})
