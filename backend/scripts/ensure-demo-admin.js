import { pool } from '../src/config/database.js'
import { ensureDemoAdmin } from '../src/services/demo-admin.service.js'

try {
  const result = await ensureDemoAdmin({
    name: process.env.DEMO_ADMIN_NAME,
    email: process.env.DEMO_ADMIN_EMAIL,
    password: process.env.DEMO_ADMIN_PASSWORD,
  })
  console.info(
    result.created
      ? 'Demo admin account created; credentials were not printed.'
      : 'Configured demo admin account already exists; no changes made.',
  )
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  await pool.end()
}
