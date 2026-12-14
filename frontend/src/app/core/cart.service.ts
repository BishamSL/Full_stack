import { Injectable, computed, signal } from '@angular/core';

import { CartLine, Product } from './models';
import { Shortage } from './error.util';

// Same limits the backend enforces on POST /api/orders (items 1-50, quantity 1-100).
export const MAX_LINES = 50;
export const MAX_QUANTITY = 100;
const STORAGE_KEY = 'ecom.cart';

export type AddResult = 'added' | 'out_of_stock' | 'cart_full' | 'max_quantity';

/**
 * The cart lives in the browser (the backend only knows orders). Price and stock here are a
 * snapshot for display; the server re-reads both when the order is placed, and its answer wins.
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly linesSignal = signal<CartLine[]>(this.load());

  readonly lines = this.linesSignal.asReadonly();
  readonly count = computed(() => this.linesSignal().reduce((n, l) => n + l.quantity, 0));
  /** Money is summed in integer cents: 0.1 + 0.2 !== 0.3 in floating point. */
  readonly totalCents = computed(() =>
    this.linesSignal().reduce((sum, l) => sum + Math.round(l.price * 100) * l.quantity, 0),
  );

  static maxFor(stock: number): number {
    return Math.min(stock, MAX_QUANTITY);
  }

  add(product: Product, quantity = 1): AddResult {
    const max = CartService.maxFor(product.stock);
    if (max < 1) return 'out_of_stock';

    const existing = this.linesSignal().find((l) => l.productId === product.id);
    if (!existing && this.linesSignal().length >= MAX_LINES) return 'cart_full';

    const wanted = (existing?.quantity ?? 0) + quantity;
    const quantityNow = Math.min(wanted, max);
    const line: CartLine = {
      productId: product.id,
      name: product.name,
      price: product.price,
      stock: product.stock,
      quantity: quantityNow,
    };
    this.commit(
      existing
        ? this.linesSignal().map((l) => (l.productId === product.id ? line : l))
        : [...this.linesSignal(), line],
    );
    return wanted > max ? 'max_quantity' : 'added';
  }

  setQuantity(productId: string, quantity: number): void {
    if (!Number.isFinite(quantity)) return;
    this.commit(
      this.linesSignal().map((l) =>
        l.productId === productId
          ? { ...l, quantity: Math.max(1, Math.min(Math.floor(quantity), CartService.maxFor(l.stock))) }
          : l,
      ),
    );
  }

  remove(productId: string): void {
    this.commit(this.linesSignal().filter((l) => l.productId !== productId));
  }

  clear(): void {
    this.commit([]);
  }

  /** The server told us the real stock (409): adjust lines and drop the ones that are gone. */
  applyShortages(shortages: Shortage[]): void {
    const byId = new Map(shortages.map((s) => [s.productId, s.available]));
    this.commit(
      this.linesSignal()
        .filter((l) => (byId.get(l.productId) ?? 1) > 0)
        .map((l) => {
          const available = byId.get(l.productId);
          return available === undefined
            ? l
            : { ...l, stock: available, quantity: Math.min(l.quantity, CartService.maxFor(available)) };
        }),
    );
  }

  private commit(lines: CartLine[]): void {
    this.linesSignal.set(lines);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      /* storage full or blocked: the cart still works for this page view */
    }
  }

  /** localStorage is user-editable input: validate everything, fall back to an empty cart. */
  private load(): CartLine[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(
          (l): l is CartLine =>
            !!l &&
            typeof l.productId === 'string' &&
            typeof l.name === 'string' &&
            Number.isFinite(l.price) &&
            l.price >= 0 &&
            Number.isInteger(l.stock) &&
            Number.isInteger(l.quantity) &&
            l.quantity >= 1,
        )
        .slice(0, MAX_LINES)
        .map((l) => ({ ...l, quantity: Math.min(l.quantity, MAX_QUANTITY) }));
    } catch {
      return [];
    }
  }
}
