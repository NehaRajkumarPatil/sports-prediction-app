import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './config/env.js'
import { authRouter } from './routes/auth.routes.js'
import { usersRouter } from './routes/users.routes.js'
import { adminRouter } from './routes/admin.routes.js'
import { matchesRouter } from './routes/matches.routes.js'
import { sportsRouter } from './routes/sports.routes.js'
import { teamsRouter } from './routes/teams.routes.js'
import { predictionsRouter } from './routes/predictions.routes.js'
import { authenticate } from './middleware/authenticate.js'
import { authorizeAdmin } from './middleware/authorize-admin.js'
import { errorHandler } from './middleware/error-handler.js'

export const app = express()

app.use(helmet())
app.use(cors({ origin: env.frontendUrl }))
app.use(express.json({ limit: '10kb' }))

app.use('/api/auth', authRouter)
app.use('/api/users', usersRouter)
app.use('/api/admin', authenticate, authorizeAdmin, adminRouter)
app.use('/api/sports', sportsRouter)
app.use('/api/teams', teamsRouter)
app.use('/api/matches', matchesRouter)
app.use('/api/predictions', predictionsRouter)

app.get('/api/health', (_request, response) => {
  response.status(200).json({
    status: 'ok',
    service: 'sports-prediction-api',
    databaseConfigured: env.databaseConfigured,
  })
})

app.use((_request, response) => {
  response.status(404).json({ error: 'Route not found' })
})

app.use(errorHandler)
