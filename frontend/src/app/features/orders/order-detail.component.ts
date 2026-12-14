import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';

import { parseError } from '../../core/error.util';
import { Order } from '../../core/models';
import { OrderService } from '../../core/order.service';

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string; notFound: boolean }
  | { status: 'ready'; order: Order };

@Component({
  selector: 'app-order-detail',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  template: `
    <p><a routerLink="/orders">← All orders</a></p>

    @switch (state().status) {
      @case ('loading') {
        <p class="muted" role="status">Loading order…</p>
      }
      @case ('error') {
        <div class="alert error" role="alert">{{ errorMessage() }}</div>
      }
      @case ('ready') {
        @if (order(); as o) {
          <h1>Order #{{ o.id.slice(0, 8) }}</h1>
          <div class="card">
            <p>
              <span class="badge" [class]="o.status">{{ o.status }}</span>
              <span class="muted"> · placed {{ o.createdAt | date: 'medium' }}</span>
            </p>

            <div class="table-wrap">
              <table class="table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th class="num">Unit price</th>
                    <th class="num">Qty</th>
                    <th class="num">Line total</th>
                  </tr>
                </thead>
                <tbody>
                  @for (item of o.items; track item.productId) {
                    <tr>
                      <td>{{ item.name }}</td>
                      <td class="num">{{ item.unitPrice | currency }}</td>
                      <td class="num">{{ item.quantity }}</td>
                      <td class="num">{{ item.lineTotal | currency }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <div class="total-row">
              <span>Total</span>
              <span>{{ o.total | currency }}</span>
            </div>
            <p class="muted" style="text-align: right; margin: 0.25rem 0 0">
              Prices are the ones recorded when you ordered.
            </p>
          </div>
        }
      }
    }
  `,
})
export class OrderDetailComponent {
  private readonly orders = inject(OrderService);

  /** From the route :id (withComponentInputBinding). */
  readonly id = input.required<string>();

  protected readonly state = signal<State>({ status: 'loading' });
  protected readonly order = computed(() => {
    const s = this.state();
    return s.status === 'ready' ? s.order : null;
  });
  protected readonly errorMessage = computed(() => {
    const s = this.state();
    return s.status === 'error' ? s.message : '';
  });

  constructor() {
    toObservable(this.id)
      .pipe(
        switchMap((id) =>
          this.orders.get(id).pipe(
            map((order): State => ({ status: 'ready', order })),
            catchError((err) => {
              const e = parseError(err);
              // The API answers 404 both for "does not exist" and for "belongs to someone else".
              const notFound = e.status === 404 || e.status === 400;
              return of<State>({
                status: 'error',
                notFound,
                message: notFound ? 'Order not found.' : e.message,
              });
            }),
            startWith<State>({ status: 'loading' }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((s) => this.state.set(s));
  }
}
