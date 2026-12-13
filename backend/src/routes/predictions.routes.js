import { Router } from 'express'
import * as predictionsController from '../controllers/predictions.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import {
  validate,
  validateParams,
  validateQuery,
} from '../middleware/validate.js'
import {
  adminPredictionListQuerySchema,
  createPredictionSchema,
  predictionHistoryQuerySchema,
  predictionIdParamsSchema,
  settleMatchSchema,
} from '../validators/predictions.validators.js'

export const predictionsRouter = Router()
export const adminPredictionsRouter = Router()

predictionsRouter.use(authenticate)
predictionsRouter.post(
  '/',
  validate(createPredictionSchema),
  predictionsController.createPrediction,
)
predictionsRouter.get(
  '/history',
  validateQuery(predictionHistoryQuerySchema),
  predictionsController.getHistory,
)
predictionsRouter.get(
  '/:id',
  validateParams(predictionIdParamsSchema),
  predictionsController.getPrediction,
)

adminPredictionsRouter.get(
  '/predictions',
  validateQuery(adminPredictionListQuerySchema),
  predictionsController.listAdminPredictions,
)

export { settleMatchSchema }
