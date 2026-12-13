import { Router } from 'express'
import * as sportsController from '../controllers/sports.controller.js'
import { validate, validateParams, validateQuery } from '../middleware/validate.js'
import {
  idParamsSchema,
  sportCreateSchema,
  sportListQuerySchema,
  sportUpdateSchema,
} from '../validators/management.validators.js'

export const sportsRouter = Router()
export const adminSportsRouter = Router()

sportsRouter.get('/', validateQuery(sportListQuerySchema), sportsController.listSports)
sportsRouter.get('/:id', validateParams(idParamsSchema), sportsController.getSport)

adminSportsRouter.post('/sports', validate(sportCreateSchema), sportsController.createSport)
adminSportsRouter.put(
  '/sports/:id',
  validateParams(idParamsSchema),
  validate(sportUpdateSchema),
  sportsController.updateSport,
)
adminSportsRouter.delete(
  '/sports/:id',
  validateParams(idParamsSchema),
  sportsController.deleteSport,
)
