// users: one row per account. Money/ids/dates use proper types; rules live in the database too
// (CHECK, UNIQUE) so no bug in application code can store invalid data.
export async function up({ sequelize }) {
  await sequelize.query(`
    CREATE TABLE users (
      id            uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
      name          varchar(100) NOT NULL,
      email         varchar(255) NOT NULL,
      password_hash varchar(100) NOT NULL,
      role          varchar(20)  NOT NULL DEFAULT 'customer'
                    CONSTRAINT users_role_check CHECK (role IN ('customer', 'admin')),
      created_at    timestamptz  NOT NULL DEFAULT now(),
      updated_at    timestamptz  NOT NULL DEFAULT now()
    );
  `);
  // Unique on lower(email): "Ada@x.com" and "ada@x.com" are the same account. This is an
  // expression index; it also makes email lookups at login fast.
  await sequelize.query('CREATE UNIQUE INDEX users_email_lower_uq ON users (lower(email));');
}

export async function down({ sequelize }) {
  await sequelize.query('DROP TABLE IF EXISTS users;');
}
