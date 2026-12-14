import { Router } from 'express';

import * as controller from './user.controller.js';
import validate from '../../middleware/validate.js';
import { authenticate } from '../../middleware/auth.js';
import { registerSchema, loginSchema, updateProfileSchema } from './user.validation.js';

const router = Router();

router.post('/register', validate(registerSchema), controller.register);
router.post('/login', validate(loginSchema), controller.login);
router.get('/me', authenticate, controller.getMe);
router.put('/me', authenticate, validate(updateProfileSchema), controller.updateMe);

export default router;
