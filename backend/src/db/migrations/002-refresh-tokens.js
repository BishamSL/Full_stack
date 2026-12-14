// refresh_tokens: many tokens belong to one user (1-to-many). Only the SHA-256 hash is stored.
export async function up({ sequelize }) {
  await sequelize.query(`
    CREATE TABLE refresh_tokens (
      id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
      -- ON DELETE CASCADE: deleting a user also deletes their tokens.
      user_id     uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
      family_id   uuid        NOT NULL,
      token_hash  char(64)    NOT NULL,
      expires_at  timestamptz NOT NULL,
      used_at     timestamptz,
      revoked_at  timestamptz,
      created_at  timestamptz NOT NULL DEFAULT now(),
      updated_at  timestamptz NOT NULL DEFAULT now()
    );
  `);
  await sequelize.query('CREATE UNIQUE INDEX refresh_tokens_hash_uq ON refresh_tokens (token_hash);');
  await sequelize.query('CREATE INDEX refresh_tokens_family_idx ON refresh_tokens (family_id);');
  // Postgres does NOT index foreign keys automatically; this serves "all tokens of a user".
  await sequelize.query('CREATE INDEX refresh_tokens_user_idx ON refresh_tokens (user_id);');
}

export async function down({ sequelize }) {
  await sequelize.query('DROP TABLE IF EXISTS refresh_tokens;');
}
