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

const page = z.coerce.number().int().min(1).max(1000000).default(1)
const limit = z.coerce.number().int().min(1).max(100).default(20)
const booleanQuery = z.enum(['true', 'false']).transform((value) => value === 'true')

const slug = z
  .string()
  .trim()
  .toLowerCase()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)

const optionalDescription = z.string().trim().max(500).nullable().optional()
const optionalCountry = z.string().trim().max(80).nullable().optional()
const optionalLogoUrl = z
  .union([z.string().url().max(2048), z.null()])
  .optional()
const scheduledAt = z
  .string()
  .datetime({ offset: true })
  .refine(
    (value) => new Date(value).getTime() > Date.now(),
    'Schedule must be in the future',
  )

export const idParamsSchema = z.object({ id }).strict()

export const sportListQuerySchema = z
  .object({ page, limit, isActive: booleanQuery.optional() })
  .strict()

export const sportCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    slug,
    description: optionalDescription,
    isActive: z.boolean().default(true),
  })
  .strict()

export const sportUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    slug: slug.optional(),
    description: optionalDescription,
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, 'At least one field is required')

export const teamListQuerySchema = z
  .object({
    page,
    limit,
    sportId: id.optional(),
    isActive: booleanQuery.optional(),
  })
  .strict()

export const teamCreateSchema = z
  .object({
    sportId: id,
    name: z.string().trim().min(1).max(120),
    shortName: z.string().trim().min(1).max(24),
    country: optionalCountry,
    logoUrl: optionalLogoUrl,
    isActive: z.boolean().default(true),
  })
  .strict()

export const teamUpdateSchema = z
  .object({
    sportId: id.optional(),
    name: z.string().trim().min(1).max(120).optional(),
    shortName: z.string().trim().min(1).max(24).optional(),
    country: optionalCountry,
    logoUrl: optionalLogoUrl,
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, 'At least one field is required')

export const matchListQuerySchema = z
  .object({
    page,
    limit,
    sportId: id.optional(),
    status: z.enum(['scheduled', 'live', 'completed', 'postponed', 'cancelled']).optional(),
  })
  .strict()

export const matchUpcomingQuerySchema = z
  .object({ page, limit, sportId: id.optional() })
  .strict()

export const matchCompletedQuerySchema = z
  .object({ page, limit, sportId: id.optional() })
  .strict()

export const matchCreateSchema = z
  .object({
    sportId: id,
    homeTeamId: id,
    awayTeamId: id,
    scheduledAt,
    venue: z.string().trim().max(160).nullable().optional(),
    details: z.string().trim().max(65000).nullable().optional(),
  })
  .strict()
  .refine((value) => value.homeTeamId !== value.awayTeamId, {
    message: 'A team cannot play against itself',
    path: ['awayTeamId'],
  })

export const matchUpdateSchema = z
  .object({
    sportId: id.optional(),
    homeTeamId: id.optional(),
    awayTeamId: id.optional(),
    scheduledAt: scheduledAt.optional(),
    venue: z.string().trim().max(160).nullable().optional(),
    details: z.string().trim().max(65000).nullable().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, 'At least one field is required')
  .refine(
    (value) =>
      value.homeTeamId === undefined ||
      value.awayTeamId === undefined ||
      value.homeTeamId !== value.awayTeamId,
    { message: 'A team cannot play against itself', path: ['awayTeamId'] },
  )

export const matchStatusSchema = z
  .object({
    status: z.enum(['scheduled', 'live', 'completed', 'postponed', 'cancelled']),
  })
  .strict()
