import { Router } from 'express'
import * as adminController from '../controllers/admin.controller.js'
import { validate, validateParams, validateQuery } from '../middleware/validate.js'
import {
  adminUserIdParamsSchema,
  adminUserListQuerySchema,
  creditAdjustmentSchema,
} from '../validators/admin.validators.js'
import { adminMatchesRouter } from './matches.routes.js'
import { adminPredictionsRouter } from './predictions.routes.js'
import { adminSportsRouter } from './sports.routes.js'
import { adminTeamsRouter } from './teams.routes.js'

export const adminRouter = Router()

adminRouter.get('/dashboard/stats', adminController.getDashboardStats)
adminRouter.get(
  '/users',
  validateQuery(adminUserListQuerySchema),
  adminController.listUsers,
)
adminRouter.post(
  '/users/:id/credits',
  validateParams(adminUserIdParamsSchema),
  validate(creditAdjustmentSchema),
  adminController.adjustUserCredits,
)
adminRouter.use(adminSportsRouter)
adminRouter.use(adminTeamsRouter)
adminRouter.use(adminMatchesRouter)
adminRouter.use(adminPredictionsRouter)
