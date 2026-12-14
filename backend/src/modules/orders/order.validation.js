import { z } from 'zod';

export const ORDER_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

// The client sends ONLY what it wants to buy. Prices, names, user and status are decided by the server.
const item = z.object({
  productId: z.string().uuid('Invalid product id'),
  quantity: z.number().int('Quantity must be a whole number').min(1).max(100),
});

export const createOrderSchema = z
  .object({ items: z.array(item).min(1, 'Order needs at least one item').max(50) })
  .refine((o) => new Set(o.items.map((i) => i.productId)).size === o.items.length, {
    message: 'Duplicate productId in items; combine them into one line',
    path: ['items'],
  });

export const updateStatusSchema = z.object({ status: z.enum(ORDER_STATUSES) });

export const orderIdParamSchema = z.object({ id: z.string().uuid('Invalid order id') });

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

// Admin "all orders": same pagination plus an optional status filter.
export const adminListQuerySchema = listQuerySchema.extend({
  status: z.enum(ORDER_STATUSES).optional(),
});
