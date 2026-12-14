// The ONLY place the Order module talks to products.
//
// Today the Product module lives in the same process, so these are plain function calls.
// In Week 2 (Day 4) Product becomes its own service and this file becomes an HTTP client
// (GET /products/..., POST /products/stock/reserve, with timeouts and retries) — and the rest of
// the Order module does not change. That is what "service boundary" means in practice.
import * as productService from '../products/product.service.js';

export const getProducts = (ids) => productService.getProductsByIds(ids);
export const reserveStock = (items) => productService.reserveStock(items);
export const releaseStock = (items) => productService.releaseStock(items);
