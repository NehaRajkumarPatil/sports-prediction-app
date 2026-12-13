import { Router } from 'express'
import * as teamsController from '../controllers/teams.controller.js'
import { validate, validateParams, validateQuery } from '../middleware/validate.js'
import {
  idParamsSchema,
  teamCreateSchema,
  teamListQuerySchema,
  teamUpdateSchema,
} from '../validators/management.validators.js'

export const teamsRouter = Router()
export const adminTeamsRouter = Router()

teamsRouter.get('/', validateQuery(teamListQuerySchema), teamsController.listTeams)
teamsRouter.get('/:id', validateParams(idParamsSchema), teamsController.getTeam)

adminTeamsRouter.post('/teams', validate(teamCreateSchema), teamsController.createTeam)
adminTeamsRouter.put(
  '/teams/:id',
  validateParams(idParamsSchema),
  validate(teamUpdateSchema),
  teamsController.updateTeam,
)
adminTeamsRouter.delete(
  '/teams/:id',
  validateParams(idParamsSchema),
  teamsController.deleteTeam,
)
