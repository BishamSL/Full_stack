// PostgreSQL storage (Sequelize). Same function signatures and return shape as the old in-memory
// version, so product.service.js did not change.
import { Op } from 'sequelize';
import sequelize from '../../db/sequelize.js';
import Product from './product.model.js';

// DECIMAL arrives as a string ("19.99"); the API exposes numbers.
const toProduct = (row) =>
  row && {
    id: row.id,
    name: row.name,
    description: row.description,
    price: Number(row.price),
    stock: row.stock,
    category: row.category,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };

const byId = (a, b) => (a.productId < b.productId ? -1 : a.productId > b.productId ? 1 : 0);

export async function create({ name, description, price, stock, category }) {
  const row = await Product.create({ name, description, price, stock, category: category ?? null });
  return toProduct(row);
}

export async function findById(id) {
  return toProduct(await Product.findByPk(id));
}

// SQL: SELECT ... ORDER BY created_at DESC, id LIMIT $1 OFFSET $2  (+ SELECT COUNT(*)).
// Served by the products_created_at_idx index.
export async function list({ page, limit }) {
  const { rows, count } = await Product.findAndCountAll({
    order: [
      ['createdAt', 'DESC'],
      ['id', 'ASC'],
    ],
    limit,
    offset: (page - 1) * limit,
  });
  return { items: rows.map(toProduct), total: count };
}

export async function update(id, changes) {
  const [count, rows] = await Product.update(changes, { where: { id }, returning: true });
  return count === 0 ? null : toProduct(rows[0]);
}

export async function remove(id) {
  return (await Product.destroy({ where: { id } })) > 0;
}

export async function findManyByIds(ids) {
  const rows = await Product.findAll({ where: { id: { [Op.in]: ids } } });
  return rows.map(toProduct);
}

// Atomic and all-or-nothing: one transaction, one conditional UPDATE per line:
//   UPDATE products SET stock = stock - :qty WHERE id = :id AND stock >= :qty
// The check and the decrement happen in the same statement, so two buyers of the last unit can
// never both succeed (no read-then-write race). If any line fails, ROLLBACK undoes the others.
// Lines are processed in id order so concurrent orders lock rows in the same order (no deadlocks).
// (items must have unique productIds — the order validation guarantees it).
export async function reserveStock(items) {
  const t = await sequelize.transaction();
  try {
    for (const { productId, quantity } of [...items].sort(byId)) {
      const [affected] = await Product.update(
        { stock: sequelize.literal(`stock - ${Number(quantity)}`) },
        { where: { id: productId, stock: { [Op.gte]: quantity } }, transaction: t },
      );
      if (affected === 0) {
        await t.rollback();
        return { ok: false, shortages: await findShortages(items) };
      }
    }
    await t.commit();
    return { ok: true };
  } catch (err) {
    await t.rollback().catch(() => {}); // may already be finished
    throw err;
  }
}

// Reports which lines are short, for the 409 error details (read after the rollback).
async function findShortages(items) {
  const rows = await Product.findAll({ where: { id: { [Op.in]: items.map((i) => i.productId) } } });
  const stockById = new Map(rows.map((p) => [p.id, p.stock]));
  return items
    .map(({ productId, quantity }) => ({ productId, requested: quantity, available: stockById.get(productId) ?? 0 }))
    .filter((s) => s.available < s.requested);
}

// Adds stock back (cancelled order). Deleted products simply match no row.
export async function releaseStock(items) {
  const t = await sequelize.transaction();
  try {
    for (const { productId, quantity } of [...items].sort(byId)) {
      await Product.update(
        { stock: sequelize.literal(`stock + ${Number(quantity)}`) },
        { where: { id: productId }, transaction: t },
      );
    }
    await t.commit();
  } catch (err) {
    await t.rollback();
    throw err;
  }
}
