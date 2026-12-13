import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { pool } from '../config/database.js'

const demoAdminSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  password: z.string().refine(
    (password) => Buffer.byteLength(password, 'utf8') >= 16,
    'Demo admin password must be at least 16 bytes',
  ).refine(
    (password) => Buffer.byteLength(password, 'utf8') <= 72,
    'Demo admin password must be no more than 72 bytes',
  ),
}).strict()

export async function ensureDemoAdmin(input) {
  const parsed = demoAdminSchema.safeParse(input)
  if (!parsed.success) {
    throw new Error('DEMO_ADMIN_NAME, DEMO_ADMIN_EMAIL, or DEMO_ADMIN_PASSWORD is invalid')
  }

  const { name, email, password } = parsed.data
  const passwordHash = await bcrypt.hash(password, 12)
  const connection = await pool.getConnection()
  let transactionStarted = false

  try {
    await connection.beginTransaction()
    transactionStarted = true

    const [existingUsers] = await connection.execute(
      'SELECT id, role, password_hash AS passwordHash FROM users WHERE email = ? LIMIT 1 FOR UPDATE',
      [email],
    )
    const existingUser = existingUsers[0]

    if (existingUser) {
      if (existingUser.role !== 'admin') {
        throw new Error('Configured demo admin email belongs to a non-admin account; no role changes were made')
      }
      if (!(await bcrypt.compare(password, existingUser.passwordHash))) {
        throw new Error('Configured demo admin already exists but the password does not match')
      }

      await connection.commit()
      transactionStarted = false
      return { created: false, id: existingUser.id }
    }

    const [result] = await connection.execute(
      `INSERT INTO users (email, password_hash, display_name, role, virtual_credits)
       VALUES (?, ?, ?, 'admin', 0.00)`,
      [email, passwordHash, name],
    )

    await connection.commit()
    transactionStarted = false
    return { created: true, id: result.insertId }
  } catch (error) {
    if (transactionStarted) {
      await connection.rollback()
    }
    if (error.code === 'ER_DUP_ENTRY') {
      throw new Error('Demo admin creation conflicted with an existing account; rerun to verify it')
    }
    throw error
  } finally {
    connection.release()
  }
}
