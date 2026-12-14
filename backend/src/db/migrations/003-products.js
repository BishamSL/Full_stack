export async function up({ sequelize }) {
  await sequelize.query(`
    CREATE TABLE products (
      id          uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
      name        varchar(200)  NOT NULL,
      description text          NOT NULL DEFAULT '',
      -- NUMERIC is exact decimal arithmetic. Never use float for money.
      price       numeric(10,2) NOT NULL CONSTRAINT products_price_check CHECK (price >= 0),
      -- Last line of defence against overselling: the database refuses negative stock
      -- even if a bug in the app tries to write it.
      stock       integer       NOT NULL DEFAULT 0 CONSTRAINT products_stock_check CHECK (stock >= 0),
      category    varchar(100),
      created_at  timestamptz   NOT NULL DEFAULT now(),
      updated_at  timestamptz   NOT NULL DEFAULT now()
    );
  `);
  // Product list is "newest first": an index in the same order lets Postgres read the page directly.
  await sequelize.query('CREATE INDEX products_created_at_idx ON products (created_at DESC, id);');
  await sequelize.query('CREATE INDEX products_category_idx ON products (category);');
}

export async function down({ sequelize }) {
  await sequelize.query('DROP TABLE IF EXISTS products;');
}
