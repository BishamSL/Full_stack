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
