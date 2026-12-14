// Indexes for the admin "all orders" screen (GET /api/orders/all):
//   - unfiltered:   ORDER BY created_at DESC LIMIT n       -> orders_created_idx
//   - by status:    WHERE status = ? ORDER BY created_at DESC -> orders_status_created_idx
// Without them Postgres would scan and sort the whole orders table on every page view.
// (orders_user_created_idx from migration 004 cannot help: its first column is user_id.)
export async function up({ sequelize }) {
  await sequelize.query('CREATE INDEX orders_created_idx ON orders (created_at DESC, id);');
  await sequelize.query('CREATE INDEX orders_status_created_idx ON orders (status, created_at DESC, id);');
}

export async function down({ sequelize }) {
  await sequelize.query('DROP INDEX IF EXISTS orders_status_created_idx;');
  await sequelize.query('DROP INDEX IF EXISTS orders_created_idx;');
}
