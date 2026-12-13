import { z } from 'zod'

const maximumId = 18446744073709551615n
const id = z
  .union([
    z.string().regex(/^[1-9]\d{0,19}$/),
    z.number().int().positive().max(Number.MAX_SAFE_INTEGER).transform(String),
  ])
  .refine((value) => BigInt(value) <= maximumId, 'Invalid ID')

const page = z.coerce.number().int().min(1).max(1000000).default(1)
const limit = z.coerce.number().int().min(1).max(100).default(20)

const decimalInput = z.union([z.number().finite(), z.string()]).transform(String)
const positiveAmount = decimalInput
  .pipe(
    z
      .string()
      .regex(/^(0|[1-9]\d{0,9})(\.\d{1,2})?$/)
      .refine((value) => {
        const [whole, fraction = ''] = value.split('.')
        return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0')) <= 999999999999n
      }, 'Amount exceeds the supported virtual-credit balance'),
  )
  .refine((value) => {
    const [whole, fraction = ''] = value.split('.')
    return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0')) > 0n
  }, 'Amount must be greater than zero')
  .transform((value) => {
    const [whole, fraction = ''] = value.split('.')
    return `${whole}.${fraction.padEnd(2, '0')}`
  })

export const adminUserListQuerySchema = z
  .object({
    page,
    limit,
    role: z.enum(['user', 'admin']).optional(),
    search: z.string().trim().max(100).optional(),
  })
  .strict()

export const adminUserIdParamsSchema = z.object({ id }).strict()

export const creditAdjustmentSchema = z
  .object({
    direction: z.enum(['credit', 'debit']),
    amount: positiveAmount,
    reason: z.string().trim().min(3).max(255),
  })
  .strict()
