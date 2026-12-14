// order_items is the join table that resolves the many-to-many relationship between
// orders and products (an order has many products; a product is in many orders).
export async function up({ sequelize }) {
  await sequelize.query(`
    CREATE TABLE order_items (
      id          uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
      -- CASCADE: lines have no meaning without their order.
      order_id    uuid          NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
      -- Deliberately NOT a foreign key: deleting/changing a product must not erase or block
      -- order history, and in Week 2 products move to another service (and database).
      product_id  uuid          NOT NULL,
      -- Snapshot of the product at purchase time.
      name        varchar(200)  NOT NULL,
      unit_price  numeric(10,2) NOT NULL CONSTRAINT order_items_price_check CHECK (unit_price >= 0),
      quantity    integer       NOT NULL CONSTRAINT order_items_qty_check CHECK (quantity > 0),
      line_total  numeric(12,2) NOT NULL CONSTRAINT order_items_total_check CHECK (line_total >= 0),
      created_at  timestamptz   NOT NULL DEFAULT now(),
      updated_at  timestamptz   NOT NULL DEFAULT now()
    );
  `);
  await sequelize.query('CREATE INDEX order_items_order_idx ON order_items (order_id);');
  await sequelize.query('CREATE INDEX order_items_product_idx ON order_items (product_id);');
}

export async function down({ sequelize }) {
  await sequelize.query('DROP TABLE IF EXISTS order_items;');
}
