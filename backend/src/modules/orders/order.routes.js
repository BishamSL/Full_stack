import { Router } from 'express';

import * as controller from './order.controller.js';
import validate from '../../middleware/validate.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import {
  createOrderSchema,
  updateStatusSchema,
  orderIdParamSchema,
  listQuerySchema,
  adminListQuerySchema,
} from './order.validation.js';

const router = Router();

// Every order route requires a logged-in user.
router.use(authenticate);

router.post('/', validate(createOrderSchema), controller.create);
router.get('/', validate(listQuerySchema, 'query'), controller.list); // my order history
// Must be declared before '/:id', otherwise "all" would be treated as an order id.
router.get('/all', authorize('admin'), validate(adminListQuerySchema, 'query'), controller.listAll);
router.get('/:id', validate(orderIdParamSchema, 'params'), controller.getOne); // owner or admin

// Only staff move an order through its lifecycle.
router.patch(
  '/:id/status',
  authorize('admin'),
  validate(orderIdParamSchema, 'params'),
  validate(updateStatusSchema),
  controller.updateStatus,
);

export default router;
