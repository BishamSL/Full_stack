import { z } from 'zod';

// Money: max 2 decimals. (In PostgreSQL on Day 5 this becomes NUMERIC(10,2) — never FLOAT for money.)
const price = z
  .number()
  .positive('Price must be greater than 0')
  .max(1_000_000)
  .refine((v) => Math.round(v * 100) / 100 === v, 'Price can have at most 2 decimal places');

const fields = {
  name: z.string().trim().min(1, 'Name is required').max(200),
  description: z.string().trim().max(2000),
  price,
  stock: z.number().int('Stock must be a whole number').min(0, 'Stock cannot be negative'),
  category: z.string().trim().min(1).max(100),
};

export const createProductSchema = z.object({
  ...fields,
  description: fields.description.default(''),
  stock: fields.stock.default(0),
  category: fields.category.optional(),
});

// Partial update (PATCH): any subset of fields, but not an empty body.
export const updateProductSchema = z
  .object(fields)
  .partial()
  .refine((o) => Object.keys(o).length > 0, 'At least one field is required');

export const idParamSchema = z.object({ id: z.string().uuid('Invalid product id') });

// Query strings are always strings, so coerce. limit is capped so one request cannot dump the table.
export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});
