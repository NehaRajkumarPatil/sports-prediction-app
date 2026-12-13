import { Router } from 'express'
import * as usersController from '../controllers/users.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { validate } from '../middleware/validate.js'
import { updateProfileSchema } from '../validators/auth.validators.js'

export const usersRouter = Router()

usersRouter.use(authenticate)
usersRouter.get('/profile', usersController.getProfile)
usersRouter.put(
  '/profile',
  validate(updateProfileSchema),
  usersController.updateProfile,
)
