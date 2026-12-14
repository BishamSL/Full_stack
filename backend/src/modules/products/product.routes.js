import { Router } from 'express';

import * as controller from './product.controller.js';
import validate from '../../middleware/validate.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import {
  createProductSchema,
  updateProductSchema,
  idParamSchema,
  listQuerySchema,
} from './product.validation.js';

const router = Router();
const adminOnly = [authenticate, authorize('admin')];

// Public: anyone can browse the catalog.
router.get('/', validate(listQuerySchema, 'query'), controller.list);
router.get('/:id', validate(idParamSchema, 'params'), controller.getOne);

// Admin only: 401 without a token, 403 for a logged-in customer.
router.post('/', ...adminOnly, validate(createProductSchema), controller.create);
router.patch(
  '/:id',
  ...adminOnly,
  validate(idParamSchema, 'params'),
  validate(updateProductSchema),
  controller.update,
);
router.delete('/:id', ...adminOnly, validate(idParamSchema, 'params'), controller.remove);

export default router;
