import { Router } from 'express'
import * as matchesController from '../controllers/matches.controller.js'
import { validate, validateParams, validateQuery } from '../middleware/validate.js'
import {
  idParamsSchema,
  matchCompletedQuerySchema,
  matchCreateSchema,
  matchListQuerySchema,
  matchStatusSchema,
  matchUpcomingQuerySchema,
  matchUpdateSchema,
} from '../validators/management.validators.js'
import { settleMatchResult } from '../controllers/predictions.controller.js'
import { settleMatchSchema } from '../validators/predictions.validators.js'

export const matchesRouter = Router()
export const adminMatchesRouter = Router()

matchesRouter.get('/', validateQuery(matchListQuerySchema), matchesController.listMatches)
matchesRouter.get(
  '/upcoming',
  validateQuery(matchUpcomingQuerySchema),
  matchesController.listUpcomingMatches,
)
matchesRouter.get(
  '/completed',
  validateQuery(matchCompletedQuerySchema),
  matchesController.listCompletedMatches,
)
matchesRouter.get('/:id', validateParams(idParamsSchema), matchesController.getMatch)

adminMatchesRouter.post(
  '/matches',
  validate(matchCreateSchema),
  matchesController.createMatch,
)
adminMatchesRouter.put(
  '/matches/:id',
  validateParams(idParamsSchema),
  validate(matchUpdateSchema),
  matchesController.updateMatch,
)
adminMatchesRouter.put(
  '/matches/:id/status',
  validateParams(idParamsSchema),
  validate(matchStatusSchema),
  matchesController.updateMatchStatus,
)
adminMatchesRouter.post(
  '/matches/:id/result',
  validateParams(idParamsSchema),
  validate(settleMatchSchema),
  settleMatchResult,
)
