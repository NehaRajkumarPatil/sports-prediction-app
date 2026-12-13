import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  adminUserIdParamsSchema,
  adminUserListQuerySchema,
  creditAdjustmentSchema,
} from '../src/validators/admin.validators.js'

test('admin user query validation applies pagination defaults and safe filters', () => {
  assert.deepEqual(adminUserListQuerySchema.parse({}), {
    page: 1,
    limit: 20,
  })
  assert.deepEqual(
    adminUserListQuerySchema.parse({ page: '2', limit: '50', role: 'user', search: ' Alex ' }),
    { page: 2, limit: 50, role: 'user', search: 'Alex' },
  )
  assert.equal(adminUserListQuerySchema.safeParse({ role: 'owner' }).success, false)
  assert.equal(adminUserListQuerySchema.safeParse({ password_hash: 'secret' }).success, false)
  assert.equal(adminUserIdParamsSchema.safeParse({ id: '18446744073709551616' }).success, false)
})

test('credit adjustments accept positive two-decimal amounts and require an audit reason', () => {
  assert.deepEqual(
    creditAdjustmentSchema.parse({
      direction: 'credit',
      amount: 25.5,
      reason: 'Approved virtual adjustment',
    }),
    { direction: 'credit', amount: '25.50', reason: 'Approved virtual adjustment' },
  )
  for (const amount of [0, -1, '1.001', '10000000000']) {
    assert.equal(
      creditAdjustmentSchema.safeParse({
        direction: 'debit',
        amount,
        reason: 'Validated audit reason',
      }).success,
      false,
    )
  }
  assert.equal(
    creditAdjustmentSchema.safeParse({
      direction: 'debit',
      amount: '1.00',
      reason: 'x',
    }).success,
    false,
  )
  assert.equal(
    creditAdjustmentSchema.safeParse({
      direction: 'refund',
      amount: '1.00',
      reason: 'Validated audit reason',
    }).success,
    false,
  )
})
