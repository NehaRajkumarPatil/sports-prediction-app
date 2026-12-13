import { z } from 'zod'

const emailSchema = z
  .string()
  .trim()
  .email()
  .max(254)
  .transform((email) => email.toLowerCase())

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .refine(
    (password) => Buffer.byteLength(password, 'utf8') <= 72,
    'Password must be no more than 72 bytes',
  )

export const registerSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    email: emailSchema,
    password: passwordSchema,
  })
  .strict()

export const loginSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1).refine(
      (password) => Buffer.byteLength(password, 'utf8') <= 72,
      'Password must be no more than 72 bytes',
    ),
  })
  .strict()

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    email: emailSchema.optional(),
  })
  .strict()
  .refine(
    (profile) => profile.name !== undefined || profile.email !== undefined,
    'At least one profile field is required',
  )
