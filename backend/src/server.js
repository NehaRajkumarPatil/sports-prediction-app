import { app } from './app.js'
import { pool } from './config/database.js'
import { env } from './config/env.js'

const server = app.listen(env.port, () => {
  console.info(`Sports Prediction API listening on http://localhost:${env.port}`)
})

const shutdown = () => {
  server.close(() => {
    pool.end()
      .then(() => process.exit(0))
      .catch((error) => {
        console.error('Failed to close the MySQL connection pool', error)
        process.exit(1)
      })
  })
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
