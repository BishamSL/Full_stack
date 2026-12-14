export async function up({ sequelize }) {
  await sequelize.query(`
    CREATE TABLE orders (
      id          uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
      -- ON DELETE RESTRICT (default behaviour made explicit): a user who has orders cannot be deleted.
      user_id     uuid          NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
      status      varchar(20)   NOT NULL DEFAULT 'pending'
                  CONSTRAINT orders_status_check
                  CHECK (status IN ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled')),
      -- Stored on purpose (denormalized): the total the customer was charged must never change,
      -- even if prices change later.
      total       numeric(12,2) NOT NULL CONSTRAINT orders_total_check CHECK (total >= 0),
      created_at  timestamptz   NOT NULL DEFAULT now(),
      updated_at  timestamptz   NOT NULL DEFAULT now()
    );
  `);
  // Composite index for order history: WHERE user_id = ? ORDER BY created_at DESC.
  // Column order matters: the equality column (user_id) first, then the sort column.
  await sequelize.query('CREATE INDEX orders_user_created_idx ON orders (user_id, created_at DESC, id);');
}

export async function down({ sequelize }) {
  await sequelize.query('DROP TABLE IF EXISTS orders;');
}
