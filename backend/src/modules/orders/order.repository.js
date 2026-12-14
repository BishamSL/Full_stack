// PostgreSQL storage (orders + order_items tables). Same function signatures and return shape as
// the old in-memory version, so order.service.js did not change.
import { Op } from 'sequelize';
import sequelize from '../../db/sequelize.js';
import { Order, OrderItem } from './order.model.js';

const toItem = (row) => ({
  productId: row.productId,
  name: row.name,
  unitPrice: Number(row.unitPrice),
  quantity: row.quantity,
  lineTotal: Number(row.lineTotal),
});

const toOrder = (row, itemRows) => ({
  id: row.id,
  userId: row.userId,
  items: itemRows.map(toItem),
  total: Number(row.total),
  status: row.status,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});

// Order header + all its lines are written in ONE transaction: both are saved, or neither.
export async function create({ userId, items, total }) {
  return sequelize.transaction(async (t) => {
    const order = await Order.create({ userId, total, status: 'pending' }, { transaction: t });
    const lines = await OrderItem.bulkCreate(
      items.map((i) => ({ ...i, orderId: order.id })),
      { transaction: t },
    );
    return toOrder(order, lines);
  });
}

// A JOIN: SELECT ... FROM orders LEFT JOIN order_items ON order_items.order_id = orders.id
export async function findById(id) {
  const row = await Order.findByPk(id, {
    include: [{ model: OrderItem, as: 'items' }],
    order: [[{ model: OrderItem, as: 'items' }, 'createdAt', 'ASC']],
  });
  return row && toOrder(row, row.items);
}

// Newest first. Two queries instead of a JOIN: LIMIT applied to a joined result would cut orders
// in half (one row per line item), and one query per order would be the "N+1" problem. So:
//   1) page of orders  (index orders_user_created_idx: WHERE user_id = ? ORDER BY created_at DESC)
//   2) all lines of those orders at once  (WHERE order_id IN (...), index order_items_order_idx)
export async function listByUser({ userId, page, limit }) {
  return listPage({ where: { userId }, page, limit });
}

// Admin view: every customer's orders, optionally filtered by status. Newest first.
// Served by orders_created_idx / orders_status_created_idx (migration 006).
export async function listAll({ status, page, limit }) {
  return listPage({ where: status ? { status } : {}, page, limit });
}

async function listPage({ where, page, limit }) {
  const { rows, count } = await Order.findAndCountAll({
    where,
    order: [
      ['createdAt', 'DESC'],
      ['id', 'ASC'],
    ],
    limit,
    offset: (page - 1) * limit,
  });

  const lines = rows.length
    ? await OrderItem.findAll({
        where: { orderId: { [Op.in]: rows.map((o) => o.id) } },
        order: [['createdAt', 'ASC']],
      })
    : [];
  const byOrder = new Map();
  for (const line of lines) {
    if (!byOrder.has(line.orderId)) byOrder.set(line.orderId, []);
    byOrder.get(line.orderId).push(line);
  }

  return { items: rows.map((o) => toOrder(o, byOrder.get(o.id) || [])), total: count };
}

// Compare-and-set: UPDATE orders SET status = $to WHERE id = $id AND status = $from.
// Returns null when the status was no longer `from`, so two concurrent requests cannot both "win".
export async function transitionStatus(id, from, to) {
  const [affected] = await Order.update({ status: to }, { where: { id, status: from } });
  return affected === 1 ? findById(id) : null;
}
