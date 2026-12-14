import { TestBed } from '@angular/core/testing';

import { CartService } from './cart.service';
import { Product } from './models';

const product = (over: Partial<Product> = {}): Product => ({
  id: 'p1',
  name: 'Widget',
  description: '',
  price: 19.99,
  stock: 10,
  category: null,
  createdAt: '',
  updatedAt: '',
  ...over,
});

/** A fresh service instance that reads whatever is currently in localStorage. */
function createCart(): CartService {
  TestBed.resetTestingModule();
  return TestBed.inject(CartService);
}

describe('CartService', () => {
  beforeEach(() => localStorage.clear());

  it('starts empty', () => {
    const cart = createCart();
    expect(cart.lines()).toEqual([]);
    expect(cart.count()).toBe(0);
    expect(cart.totalCents()).toBe(0);
  });

  it('adds products and sums quantities for the same product', () => {
    const cart = createCart();
    expect(cart.add(product())).toBe('added');
    expect(cart.add(product())).toBe('added');
    expect(cart.lines().length).toBe(1);
    expect(cart.count()).toBe(2);
  });

  it('computes totals in integer cents (no floating point drift)', () => {
    const cart = createCart();
    cart.add(product({ id: 'a', price: 0.1 }), 3);
    cart.add(product({ id: 'b', price: 0.2 }), 3);
    expect(cart.totalCents()).toBe(90); // 3*0.1 + 3*0.2 is exactly 0.90, not 0.9000000000000001
    cart.add(product({ id: 'c', price: 19.99 }), 3);
    expect(cart.totalCents()).toBe(90 + 5997);
  });

  it('refuses out-of-stock products and clamps to the available stock', () => {
    const cart = createCart();
    expect(cart.add(product({ stock: 0 }))).toBe('out_of_stock');
    expect(cart.lines().length).toBe(0);

    expect(cart.add(product({ stock: 3 }), 2)).toBe('added');
    expect(cart.add(product({ stock: 3 }), 2)).toBe('max_quantity');
    expect(cart.lines()[0].quantity).toBe(3);
  });

  it('never exceeds 100 per line or 50 lines (backend limits)', () => {
    const cart = createCart();
    cart.add(product({ stock: 5000 }), 500);
    expect(cart.lines()[0].quantity).toBe(100);

    for (let i = 0; i < 49; i++) cart.add(product({ id: `x${i}` }));
    expect(cart.lines().length).toBe(50);
    expect(cart.add(product({ id: 'one-too-many' }))).toBe('cart_full');
  });

  it('setQuantity clamps between 1 and the stock, and ignores NaN', () => {
    const cart = createCart();
    cart.add(product({ stock: 5 }));
    cart.setQuantity('p1', 99);
    expect(cart.lines()[0].quantity).toBe(5);
    cart.setQuantity('p1', 0);
    expect(cart.lines()[0].quantity).toBe(1);
    cart.setQuantity('p1', Number.NaN);
    expect(cart.lines()[0].quantity).toBe(1);
  });

  it('persists to localStorage and restores it', () => {
    const cart = createCart();
    cart.add(product(), 2);
    const restored = createCart();
    expect(restored.count()).toBe(2);
    expect(restored.lines()[0].name).toBe('Widget');
  });

  it('survives corrupt or tampered storage', () => {
    localStorage.setItem('ecom.cart', '{not json');
    expect(createCart().lines()).toEqual([]);

    localStorage.setItem('ecom.cart', JSON.stringify({ hello: 'world' }));
    expect(createCart().lines()).toEqual([]);

    localStorage.setItem(
      'ecom.cart',
      JSON.stringify([
        { productId: 'ok', name: 'Fine', price: 1, stock: 5, quantity: 1000 },
        { productId: 'bad', name: 'Negative', price: -5, stock: 5, quantity: 1 },
        { productId: 'bad2', name: 'Zero qty', price: 5, stock: 5, quantity: 0 },
        null,
      ]),
    );
    const cart = createCart();
    expect(cart.lines().map((l) => l.productId)).toEqual(['ok']);
    expect(cart.lines()[0].quantity).toBe(100);
  });

  it('applyShortages lowers quantities and removes sold-out lines', () => {
    const cart = createCart();
    cart.add(product({ id: 'a', stock: 10 }), 8);
    cart.add(product({ id: 'b', stock: 10 }), 2);
    cart.add(product({ id: 'c', stock: 10 }), 4);
    cart.applyShortages([
      { productId: 'a', requested: 8, available: 3 },
      { productId: 'b', requested: 2, available: 0 },
    ]);
    const byId = Object.fromEntries(cart.lines().map((l) => [l.productId, l]));
    expect(byId['a'].quantity).toBe(3);
    expect(byId['a'].stock).toBe(3);
    expect(byId['b']).toBeUndefined();
    expect(byId['c'].quantity).toBe(4);
  });

  it('remove and clear', () => {
    const cart = createCart();
    cart.add(product({ id: 'a' }));
    cart.add(product({ id: 'b' }));
    cart.remove('a');
    expect(cart.lines().map((l) => l.productId)).toEqual(['b']);
    cart.clear();
    expect(cart.lines()).toEqual([]);
    expect(createCart().lines()).toEqual([]);
  });
});
