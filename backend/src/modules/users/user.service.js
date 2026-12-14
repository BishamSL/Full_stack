import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import env from '../../config/env.js';
import AppError from '../../utils/AppError.js';
import * as repo from './user.repository.js';

// Never expose passwordHash outside this module.
const toPublic = ({ id, name, email, role, createdAt }) => ({ id, name, email, role, createdAt });

// Valid bcrypt hash of a random string; compared against when the email is unknown so
// "unknown email" and "wrong password" take about the same time (no timing-based enumeration).
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', env.bcryptRounds);

export async function register({ name, email, password }) {
  if (await repo.findByEmail(email)) {
    throw new AppError(409, 'Email already registered');
  }
  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  // role is never taken from the request: everyone registers as a customer.
  const user = await repo.create({ name, email, passwordHash });
  return toPublic(user);
}

export async function login({ email, password }) {
  const user = await repo.findByEmail(email);
  const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !ok) {
    throw new AppError(401, 'Invalid credentials');
  }

  const token = jwt.sign({ role: user.role }, env.jwtSecret, {
    algorithm: 'HS256',
    subject: user.id,
    expiresIn: env.jwtExpiresIn,
  });
  return { token, user: toPublic(user) };
}

export async function getProfile(id) {
  const user = await repo.findById(id);
  if (!user) throw new AppError(404, 'User not found');
  return toPublic(user);
}

export async function updateProfile(id, { name }) {
  const user = await repo.update(id, { name });
  if (!user) throw new AppError(404, 'User not found');
  return toPublic(user);
}
