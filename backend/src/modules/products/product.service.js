import AppError from '../../utils/AppError.js';
import * as repo from './product.repository.js';

export async function createProduct(data) {
  return repo.create(data);
}

export async function getProduct(id) {
  const product = await repo.findById(id);
  if (!product) throw new AppError(404, 'Product not found');
  return product;
}

export async function listProducts({ page, limit }) {
  const { items, total } = await repo.list({ page, limit });
  return {
    data: items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function updateProduct(id, changes) {
  const product = await repo.update(id, changes);
  if (!product) throw new AppError(404, 'Product not found');
  return product;
}

export async function deleteProduct(id) {
  // Note for Day 4: orders must store a snapshot (name, price) of what was bought,
  // because deleting a product here must not rewrite order history.
  const deleted = await repo.remove(id);
  if (!deleted) throw new AppError(404, 'Product not found');
}
