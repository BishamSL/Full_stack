import AppError from '../../utils/AppError.js';
import * as repo from './order.repository.js';
import * as products from './product.gateway.js';

// Order lifecycle as a state machine: status may only move along these edges.
const TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [], // terminal
  cancelled: [], // terminal
};

// Money is added up in integer cents to avoid floating-point drift (0.1 + 0.2 !== 0.3).
const toCents = (amount) => Math.round(amount * 100);
const fromCents = (cents) => cents / 100;

export async function createOrder(userId, { items }) {
  const requested = await products.getProducts(items.map((i) => i.productId));
  const byId = new Map(requested.map((p) => [p.id, p]));

  const missing = items.filter((i) => !byId.has(i.productId));
  if (missing.length > 0) {
    throw new AppError(
      400,
      'Some products do not exist',
      missing.map((i) => ({ field: 'items.productId', message: `Unknown product ${i.productId}` })),
    );
  }

  // All-or-nothing: throws 409 (with per-product details) and changes nothing if any line is short.
  await products.reserveStock(items);

  // Snapshot name/price at purchase time, so later product edits/deletes never rewrite history.
  let totalCents = 0;
  const lines = items.map(({ productId, quantity }) => {
    const product = byId.get(productId);
    const lineCents = toCents(product.price) * quantity;
    totalCents += lineCents;
    return {
      productId,
      name: product.name,
      unitPrice: product.price,
      quantity,
      lineTotal: fromCents(lineCents),
    };
  });

  try {
    return await repo.create({ userId, items: lines, total: fromCents(totalCents) });
  } catch (err) {
    await products.releaseStock(items); // do not leak reserved stock if saving the order fails
    throw err;
  }
}

// Ownership check (anti-IDOR): customers only see their own orders; admins see any.
// A foreign order is reported as 404, not 403, so order ids cannot be probed.
export async function getOrder(user, id) {
  const order = await repo.findById(id);
  if (!order || (user.role !== 'admin' && order.userId !== user.id)) {
    throw new AppError(404, 'Order not found');
  }
  return order;
}

export async function listMyOrders(userId, { page, limit }) {
  const { items, total } = await repo.listByUser({ userId, page, limit });
  return {
    data: items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

// Staff view of every order (the route is admin-only).
export async function listAllOrders({ page, limit, status }) {
  const { items, total } = await repo.listAll({ status, page, limit });
  return {
    data: items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function updateStatus(id, newStatus) {
  const order = await repo.findById(id);
  if (!order) throw new AppError(404, 'Order not found');

  if (!TRANSITIONS[order.status].includes(newStatus)) {
    throw new AppError(409, `Cannot change order status from '${order.status}' to '${newStatus}'`);
  }

  const updated = await repo.transitionStatus(id, order.status, newStatus);
  if (!updated) {
    // Someone else changed the status between our read and write.
    throw new AppError(409, 'Order status was changed by another request; reload and retry');
  }

  // Only the request that actually won the transition restores stock, so it happens exactly once.
  if (newStatus === 'cancelled') {
    await products.releaseStock(order.items);
  }
  return updated;
}
