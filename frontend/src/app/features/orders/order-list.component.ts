import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';

import { parseError } from '../../core/error.util';
import { Order, Page } from '../../core/models';
import { OrderService } from '../../core/order.service';

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; page: Page<Order> };

@Component({
  selector: 'app-order-list',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  template: `
    <h1>My orders</h1>

    @switch (state().status) {
      @case ('loading') {
        <p class="muted" role="status">Loading your orders…</p>
      }
      @case ('error') {
        <div class="alert error" role="alert">{{ errorMessage() }}</div>
      }
      @case ('ready') {
        @if (readyPage(); as p) {
          @if (p.data.length === 0) {
            <div class="card empty">
              <p>
                @if (currentPage() > 1) { No orders on this page. } @else { You have not placed any orders yet. }
              </p>
              <a class="btn" routerLink="/products">Browse products</a>
            </div>
          } @else {
            <div class="card table-wrap">
              <table class="table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Placed</th>
                    <th class="hide-sm">Items</th>
                    <th>Status</th>
                    <th class="num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  @for (order of p.data; track order.id) {
                    <tr>
                      <td><a [routerLink]="['/orders', order.id]">#{{ order.id.slice(0, 8) }}</a></td>
                      <td>{{ order.createdAt | date: 'medium' }}</td>
                      <td class="hide-sm">{{ itemCount(order) }}</td>
                      <td><span class="badge" [class]="order.status">{{ order.status }}</span></td>
                      <td class="num">{{ order.total | currency }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <nav class="pagination" aria-label="Pagination">
              <a
                class="btn secondary small"
                routerLink="/orders"
                [queryParams]="{ page: p.pagination.page - 1 }"
                [style.pointer-events]="p.pagination.page <= 1 ? 'none' : null"
                [style.opacity]="p.pagination.page <= 1 ? 0.5 : null"
                [attr.aria-disabled]="p.pagination.page <= 1"
                >← Newer</a
              >
              <span>Page {{ p.pagination.page }} of {{ p.pagination.totalPages }}</span>
              <a
                class="btn secondary small"
                routerLink="/orders"
                [queryParams]="{ page: p.pagination.page + 1 }"
                [style.pointer-events]="p.pagination.page >= p.pagination.totalPages ? 'none' : null"
                [style.opacity]="p.pagination.page >= p.pagination.totalPages ? 0.5 : null"
                [attr.aria-disabled]="p.pagination.page >= p.pagination.totalPages"
                >Older →</a
              >
            </nav>
          }
        }
      }
    }
  `,
})
export class OrderListComponent {
  private readonly orders = inject(OrderService);

  readonly page = input<string | undefined>();
  protected readonly currentPage = computed(() => {
    const n = Number.parseInt(this.page() ?? '1', 10);
    return Number.isFinite(n) && n >= 1 ? n : 1;
  });

  protected readonly state = signal<State>({ status: 'loading' });
  protected readonly readyPage = computed(() => {
    const s = this.state();
    return s.status === 'ready' ? s.page : null;
  });
  protected readonly errorMessage = computed(() => {
    const s = this.state();
    return s.status === 'error' ? s.message : '';
  });

  constructor() {
    toObservable(this.currentPage)
      .pipe(
        switchMap((page) =>
          this.orders.list(page, 10).pipe(
            map((result): State => ({ status: 'ready', page: result })),
            catchError((err) => of<State>({ status: 'error', message: parseError(err).message })),
            startWith<State>({ status: 'loading' }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((s) => this.state.set(s));
  }

  itemCount(order: Order): number {
    return order.items.reduce((n, i) => n + i.quantity, 0);
  }
}
