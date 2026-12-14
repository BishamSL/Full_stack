// In-memory refresh-token store (PostgreSQL on Day 5, possibly Redis in Week 3).
// Only the SHA-256 hash of a token is stored, never the token itself, so a leaked store
// cannot be used to impersonate users.
//
// A "family" is the chain of tokens created from one login: login -> refresh -> refresh ...
// Each token can be used once. Reusing an old one means it was stolen, so the family is revoked.
import { randomUUID } from 'node:crypto';

const tokens = new Map(); // tokenHash -> record

export async function create({ userId, familyId, tokenHash, expiresAt }) {
  const record = {
    id: randomUUID(),
    userId,
    familyId,
    tokenHash,
    expiresAt,
    usedAt: null,
    revokedAt: null,
  };
  tokens.set(tokenHash, record);
  return record;
}

export async function findByHash(tokenHash) {
  return tokens.get(tokenHash) || null;
}

// Atomic "use once": true only for the first caller. With SQL this becomes
// UPDATE ... SET used_at = now() WHERE token_hash = $1 AND used_at IS NULL.
export async function markUsed(tokenHash) {
  const record = tokens.get(tokenHash);
  if (!record || record.usedAt || record.revokedAt) return false;
  record.usedAt = Date.now();
  return true;
}

export async function revokeFamily(familyId) {
  const now = Date.now();
  for (const record of tokens.values()) {
    if (record.familyId === familyId && !record.revokedAt) record.revokedAt = now;
  }
}
