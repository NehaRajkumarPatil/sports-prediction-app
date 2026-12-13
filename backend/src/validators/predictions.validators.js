import { z } from 'zod'

const maximumId = 18446744073709551615n
const idString = z
  .string()
  .regex(/^[1-9]\d{0,19}$/)
  .refine(
    (value) => /^[1-9]\d{0,19}$/.test(value) && BigInt(value) <= maximumId,
    'Invalid ID',
  )
const id = z.union([
  idString,
  z
    .number()
    .int()
    .positive()
    .max(Number.MAX_SAFE_INTEGER)
    .transform((value) => String(value)),
])

const amountString = z
  .string()
  .regex(/^(0|[1-9]\d{0,9})(\.\d{1,2})?$/)
  .refine((value) => {
    if (!/^(0|[1-9]\d{0,9})(\.\d{1,2})?$/.test(value)) {
      return false
    }
    const [whole, fraction = ''] = value.split('.')
    return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0')) <= 999999999999n
  })

const decimalInput = z.union([z.number().finite(), z.string()]).transform(String)

const creditsUsed = decimalInput
  .pipe(amountString)
  .refine((value) => {
    const [whole, fraction = ''] = value.split('.')
    return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0')) > 0n
  }, 'Credits used must be greater than zero')
  .transform((value) => {
    const [whole, fraction = ''] = value.split('.')
    return `${whole}.${fraction.padEnd(2, '0')}`
  })

const score = decimalInput
  .pipe(
    z
      .string()
      .regex(/^(0|[1-9]\d{0,5})(\.\d{1,2})?$/)
      .transform((value) => {
        const [whole, fraction = ''] = value.split('.')
        return `${whole}.${fraction.padEnd(2, '0')}`
      }),
  )

const page = z.coerce.number().int().min(1).max(1000000).default(1)
const limit = z.coerce.number().int().min(1).max(100).default(20)
const status = z.enum(['pending', 'won', 'lost', 'void'])

export const createPredictionSchema = z
  .object({
    match_id: id,
    selected_team_id: id,
    credits_used: creditsUsed,
  })
  .strict()

export const predictionIdParamsSchema = z.object({ id }).strict()

export const predictionHistoryQuerySchema = z
  .object({ page, limit, status: status.optional(), match_id: id.optional() })
  .strict()

export const adminPredictionListQuerySchema = z
  .object({
    page,
    limit,
    status: status.optional(),
    match_id: id.optional(),
    user_id: id.optional(),
  })
  .strict()

export const settleMatchSchema = z
  .object({
    winning_team_id: id,
    home_score: score,
    away_score: score,
  })
  .strict()
