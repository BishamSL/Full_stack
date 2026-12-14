// In-memory storage. Replaced by PostgreSQL on Week 1 Day 5 (orders + order_items tables).
import { randomUUID } from 'node:crypto';

const orders = new Map(); // id -> order (insertion order = creation order)

export async function create({ userId, items, total }) {
  const now = new Date().toISOString();
  const order = {
    id: randomUUID(),
    userId,
    items,
    total,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  };
  orders.set(order.id, order);
  return order;
}

export async function findById(id) {
  return orders.get(id) || null;
}

// Newest first. SQL: WHERE user_id = $1 ORDER BY created_at DESC LIMIT/OFFSET (+ COUNT).
export async function listByUser({ userId, page, limit }) {
  const mine = [...orders.values()].filter((o) => o.userId === userId).reverse();
  const offset = (page - 1) * limit;
  return { items: mine.slice(offset, offset + limit), total: mine.length };
}

// Compare-and-set: only changes the status if it is still `from`. Returns null otherwise, so two
// concurrent requests cannot both "win" the same transition. SQL: UPDATE ... WHERE id=$1 AND status=$2.
export async function transitionStatus(id, from, to) {
  const order = orders.get(id);
  if (!order || order.status !== from) return null;
  order.status = to;
  order.updatedAt = new Date().toISOString();
  return order;
}
