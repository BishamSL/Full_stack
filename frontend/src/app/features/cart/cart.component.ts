import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth.service';
import { CartService } from '../../core/cart.service';
import { parseError } from '../../core/error.util';
import { OrderService } from '../../core/order.service';

@Component({
  selector: 'app-cart',
  imports: [CurrencyPipe, RouterLink],
  template: `
    <h1>Your cart</h1>

    @if (problems().length > 0) {
      <div class="alert error" role="alert">
        <strong>{{ problemTitle() }}</strong>
        <ul>
          @for (p of problems(); track p) {
            <li>{{ p }}</li>
          }
        </ul>
      </div>
    }

    @if (cart.lines().length === 0) {
      <div class="card empty">
        <p>Your cart is empty.</p>
        <a class="btn" routerLink="/products">Browse products</a>
      </div>
    } @else {
      <div class="card">
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Product</th>
                <th class="num hide-sm">Price</th>
                <th>Quantity</th>
                <th class="num">Subtotal</th>
                <th><span class="sr-only">Remove</span></th>
              </tr>
            </thead>
            <tbody>
              @for (line of cart.lines(); track line.productId) {
                <tr>
                  <td>{{ line.name }}</td>
                  <td class="num hide-sm">{{ line.price | currency }}</td>
                  <td>
                    <input
                      class="qty"
                      type="number"
                      min="1"
                      [max]="maxFor(line.stock)"
                      [value]="line.quantity"
                      [attr.aria-label]="'Quantity of ' + line.name"
                      (change)="setQuantity(line.productId, $event)"
                    />
                  </td>
                  <td class="num">{{ line.price * line.quantity | currency }}</td>
                  <td class="num">
                    <button type="button" class="btn danger small" (click)="cart.remove(line.productId)">
                      Remove
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <div class="total-row">
          <span>Estimated total</span>
          <span>{{ cart.totalCents() / 100 | currency }}</span>
        </div>
        <p class="muted" style="text-align: right; margin: 0.25rem 0 0">
          Final prices are confirmed by the server when you place the order.
        </p>

        <div class="actions">
          <button type="button" class="btn secondary" (click)="cart.clear()" [disabled]="placing()">Clear cart</button>
          <button type="button" class="btn" (click)="placeOrder()" [disabled]="placing()">
            @if (placing()) { Placing order… } @else if (auth.isLoggedIn()) { Place order } @else { Log in to place order }
          </button>
        </div>
      </div>
    }
  `,
  styles: `
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
    }
  `,
})
export class CartComponent {
  protected readonly cart = inject(CartService);
  protected readonly auth = inject(AuthService);
  private readonly orders = inject(OrderService);
  private readonly router = inject(Router);

  protected readonly placing = signal(false);
  protected readonly problems = signal<string[]>([]);
  protected readonly problemTitle = signal('');

  maxFor(stock: number): number {
    return CartService.maxFor(stock);
  }

  setQuantity(productId: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    this.cart.setQuantity(productId, input.valueAsNumber);
    // Show the clamped value (e.g. user typed 999) instead of what they typed.
    const line = this.cart.lines().find((l) => l.productId === productId);
    if (line) input.value = String(line.quantity);
  }

  placeOrder(): void {
    if (this.placing() || this.cart.lines().length === 0) return;

    if (!this.auth.isLoggedIn()) {
      void this.router.navigate(['/login'], { queryParams: { returnUrl: '/cart' } });
      return;
    }

    // `placing` also disables the button: a double-click must not create two orders
    // (real idempotency keys come in Week 5).
    this.placing.set(true);
    this.problems.set([]);
    const items = this.cart.lines().map(({ productId, quantity }) => ({ productId, quantity }));

    this.orders.create(items).subscribe({
      next: (order) => {
        this.cart.clear();
        void this.router.navigate(['/orders', order.id]);
      },
      error: (err) => {
        this.handleOrderError(err);
        this.placing.set(false);
      },
    });
  }

  private handleOrderError(err: unknown): void {
    const e = parseError(err);
    const nameOf = (id: string) => this.cart.lines().find((l) => l.productId === id)?.name ?? 'A product';

    if (e.status === 409 && e.shortages.length > 0) {
      this.problemTitle.set('Not enough stock. Nothing was ordered — we adjusted your cart:');
      this.problems.set(
        e.shortages.map((s) =>
          s.available === 0
            ? `${nameOf(s.productId)} is sold out and was removed.`
            : `${nameOf(s.productId)}: only ${s.available} left (you asked for ${s.requested}).`,
        ),
      );
      this.cart.applyShortages(e.shortages);
    } else if (e.unknownProductIds.length > 0) {
      this.problemTitle.set('Some products are no longer available and were removed from your cart:');
      this.problems.set(e.unknownProductIds.map((id) => nameOf(id)));
      for (const id of e.unknownProductIds) this.cart.remove(id);
    } else {
      this.problemTitle.set('Could not place the order.');
      this.problems.set([e.message]);
    }
  }
}
