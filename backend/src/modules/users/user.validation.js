import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: z.string().trim().toLowerCase().email('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(72),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
});

// Only name is editable. Unknown keys (e.g. "role") are stripped by zod, so they can never be set here.
export const updateProfileSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
});
