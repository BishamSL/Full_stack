// In-memory storage. Replaced by PostgreSQL on Week 1 Day 5 — keep the same function
// signatures so the service layer does not change. Data is lost on restart.
import { randomUUID } from 'node:crypto';

const products = new Map(); // id -> product (Map keeps insertion order)

export async function create({ name, description, price, stock, category }) {
  const now = new Date().toISOString();
  const product = {
    id: randomUUID(),
    name,
    description,
    price,
    stock,
    category: category ?? null,
    createdAt: now,
    updatedAt: now,
  };
  products.set(product.id, product);
  return product;
}

export async function findById(id) {
  return products.get(id) || null;
}

// Newest first. In SQL: ORDER BY created_at DESC, id LIMIT $1 OFFSET $2 + SELECT COUNT(*).
export async function list({ page, limit }) {
  const all = [...products.values()].reverse();
  const offset = (page - 1) * limit;
  return { items: all.slice(offset, offset + limit), total: all.length };
}

export async function update(id, changes) {
  const product = products.get(id);
  if (!product) return null;
  Object.assign(product, changes, { updatedAt: new Date().toISOString() });
  return product;
}

export async function remove(id) {
  return products.delete(id);
}

export async function findManyByIds(ids) {
  return ids.map((id) => products.get(id)).filter(Boolean);
}

// Atomic and all-or-nothing: either every line is reserved or nothing changes.
// There is no `await` between the check and the decrement, so no other request can interleave
// in single-threaded Node. In SQL this becomes a transaction with
//   UPDATE products SET stock = stock - $qty WHERE id = $id AND stock >= $qty
// (items must have unique productIds — the order validation guarantees it).
export async function reserveStock(items) {
  const shortages = [];
  for (const { productId, quantity } of items) {
    const product = products.get(productId);
    const available = product ? product.stock : 0;
    if (available < quantity) shortages.push({ productId, requested: quantity, available });
  }
  if (shortages.length > 0) return { ok: false, shortages };

  for (const { productId, quantity } of items) products.get(productId).stock -= quantity;
  return { ok: true };
}

export async function releaseStock(items) {
  for (const { productId, quantity } of items) {
    const product = products.get(productId);
    if (product) product.stock += quantity; // product may have been deleted meanwhile
  }
}
