import { createHash, randomBytes, randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import env from '../../config/env.js';
import AppError from '../../utils/AppError.js';
import * as repo from './user.repository.js';
import * as tokenRepo from './refreshToken.repository.js';

// Never expose passwordHash outside this module.
const toPublic = ({ id, name, email, role, createdAt }) => ({ id, name, email, role, createdAt });

// Valid bcrypt hash of a random string; compared against when the email is unknown so
// "unknown email" and "wrong password" take about the same time (no timing-based enumeration).
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', env.bcryptRounds);

// Refresh tokens are 384 random bits, so a fast hash (SHA-256) is enough — unlike passwords,
// they cannot be brute-forced.
const hashToken = (token) => createHash('sha256').update(token).digest('hex');

function signAccessToken(user) {
  return jwt.sign({ role: user.role }, env.jwtSecret, {
    algorithm: 'HS256',
    subject: user.id,
    expiresIn: env.jwtExpiresIn,
  });
}

// Creates and stores a refresh token; returns the raw value (only time it exists in plain text).
async function issueRefreshToken(userId, familyId = randomUUID()) {
  const token = randomBytes(48).toString('base64url');
  await tokenRepo.create({
    userId,
    familyId,
    tokenHash: hashToken(token),
    expiresAt: Date.now() + env.refreshTokenTtlMs,
  });
  return token;
}

export async function register({ name, email, password }) {
  if (await repo.findByEmail(email)) {
    throw new AppError(409, 'Email already registered');
  }
  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  // role is never taken from the request: everyone registers as a customer.
  const user = await repo.create({ name, email, passwordHash });
  return toPublic(user);
}

// Used only by the startup seed. The public register endpoint can never create an admin.
export async function ensureAdmin({ name, email, password }) {
  if (await repo.findByEmail(email)) return;
  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  await repo.create({ name, email, passwordHash, role: 'admin' });
}

export async function login({ email, password }) {
  const user = await repo.findByEmail(email);
  const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !ok) {
    throw new AppError(401, 'Invalid credentials');
  }

  return {
    accessToken: signAccessToken(user),
    refreshToken: await issueRefreshToken(user.id), // new family per login
    user: toPublic(user),
  };
}

// Rotation: every refresh consumes the presented token and issues a new one in the same family.
export async function refresh(presentedToken) {
  if (!presentedToken) throw new AppError(401, 'Refresh token missing');

  const tokenHash = hashToken(presentedToken);
  const record = await tokenRepo.findByHash(tokenHash);
  if (!record) throw new AppError(401, 'Invalid refresh token');

  if (record.expiresAt <= Date.now()) {
    throw new AppError(401, 'Refresh token expired');
  }

  // markUsed succeeds only once. A second use (or a revoked family) means the token leaked:
  // kill every token descended from this login so neither the thief nor the victim keeps access.
  const firstUse = await tokenRepo.markUsed(tokenHash);
  if (!firstUse) {
    await tokenRepo.revokeFamily(record.familyId);
    throw new AppError(401, 'Refresh token reuse detected; please log in again');
  }

  const user = await repo.findById(record.userId);
  if (!user) {
    await tokenRepo.revokeFamily(record.familyId);
    throw new AppError(401, 'Invalid refresh token');
  }

  return {
    accessToken: signAccessToken(user),
    refreshToken: await issueRefreshToken(user.id, record.familyId),
    user: toPublic(user),
  };
}

// Revokes the whole login session (family). Idempotent: unknown/missing token is not an error.
export async function logout(presentedToken) {
  if (!presentedToken) return;
  const record = await tokenRepo.findByHash(hashToken(presentedToken));
  if (record) await tokenRepo.revokeFamily(record.familyId);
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
