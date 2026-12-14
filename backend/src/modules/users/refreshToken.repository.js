// Refresh-token store in PostgreSQL (possibly Redis in Week 3).
// Only the SHA-256 hash of a token is stored, never the token itself, so a leaked database
// cannot be used to impersonate users.
//
// A "family" is the chain of tokens created from one login: login -> refresh -> refresh ...
// Each token can be used once. Reusing an old one means it was stolen, so the family is revoked.
import RefreshToken from './refreshToken.model.js';

const ms = (date) => (date ? date.getTime() : null);

const toRecord = (row) =>
  row && {
    id: row.id,
    userId: row.userId,
    familyId: row.familyId,
    tokenHash: row.tokenHash,
    expiresAt: ms(row.expiresAt), // the service compares against Date.now()
    usedAt: ms(row.usedAt),
    revokedAt: ms(row.revokedAt),
  };

export async function create({ userId, familyId, tokenHash, expiresAt }) {
  const row = await RefreshToken.create({ userId, familyId, tokenHash, expiresAt: new Date(expiresAt) });
  return toRecord(row);
}

export async function findByHash(tokenHash) {
  return toRecord(await RefreshToken.findOne({ where: { tokenHash } }));
}

// Atomic "use once": a single UPDATE ... WHERE used_at IS NULL. The database serializes concurrent
// updates of the same row, so exactly one caller sees affected = 1.
export async function markUsed(tokenHash) {
  const [affected] = await RefreshToken.update(
    { usedAt: new Date() },
    { where: { tokenHash, usedAt: null, revokedAt: null } },
  );
  return affected === 1;
}

export async function revokeFamily(familyId) {
  await RefreshToken.update({ revokedAt: new Date() }, { where: { familyId, revokedAt: null } });
}
