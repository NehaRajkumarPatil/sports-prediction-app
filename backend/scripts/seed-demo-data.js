import mysql from 'mysql2/promise'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { env } from '../src/config/env.js'

const seedFile = fileURLToPath(new URL('../database/seed.sql', import.meta.url))
let connection

try {
  const sql = await readFile(seedFile, 'utf8')
  connection = await mysql.createConnection({
    host: env.database.host,
    port: env.database.port,
    user: env.database.user,
    password: env.database.password,
    database: env.database.name,
    ...(env.database.ssl ? { ssl: env.database.ssl } : {}),
    multipleStatements: true,
  })
  await connection.query(sql)

  const [counts] = await connection.query(`
    SELECT
      (SELECT COUNT(*) FROM sports WHERE slug IN ('football', 'cricket', 'basketball')) AS sports,
      (SELECT COUNT(*) FROM matches WHERE details LIKE 'Demo fixture key:%') AS matches,
      (SELECT COUNT(*) FROM results r
       INNER JOIN matches m ON m.id = r.match_id
       WHERE m.details LIKE 'Demo fixture key:%') AS results
  `)
  console.info(
    `Demo data ready: ${counts[0].sports} sports, ${counts[0].matches} matches, ${counts[0].results} results.`,
  )
} catch (error) {
  if (connection) {
    await connection.rollback()
  }
  console.error('Demo data seeding failed:', error.message)
  process.exitCode = 1
} finally {
  if (connection) {
    await connection.end()
  }
}
