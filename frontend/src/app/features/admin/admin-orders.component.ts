import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';

import { parseError } from '../../core/error.util';
import { Order, OrderStatus, Page } from '../../core/models';
import { ORDER_STATUSES, isOrderStatus, nextStatuses } from '../../core/order-status';
import { OrderService } from '../../core/order.service';

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; page: Page<Order> };

const BUTTON_LABEL: Record<OrderStatus, string> = {
  pending: 'Reopen',
  confirmed: 'Confirm',
  shipped: 'Mark shipped',
  delivered: 'Mark delivered',
  cancelled: 'Cancel order',
};

@Component({
  selector: 'app-admin-orders',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  template: `
    <h1>All orders <span class="badge">admin</span></h1>

    <div class="toolbar">
      <label for="status-filter">Status</label>
      <select id="status-filter" [value]="statusFilter() ?? ''" (change)="setFilter($event)">
        <option value="">All</option>
        @for (s of statuses; track s) {
          <option [value]="s">{{ s }}</option>
        }
      </select>
    </div>

    @if (message(); as m) {
      <div class="alert" [class.success]="m.kind === 'success'" [class.error]="m.kind === 'error'" role="status">
        {{ m.text }}
      </div>
    }

    @switch (state().status) {
      @case ('loading') {
        <p class="muted" role="status">Loading orders…</p>
      }
      @case ('error') {
        <div class="alert error" role="alert">{{ errorMessage() }}</div>
      }
      @case ('ready') {
        @if (readyPage(); as p) {
          @if (p.data.length === 0) {
            <div class="card empty">
              <p>
                @if (statusFilter()) { No {{ statusFilter() }} orders. } @else { No orders yet. }
              </p>
            </div>
          } @else {
            <div class="card table-wrap">
              <table class="table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th class="hide-sm">Customer</th>
                    <th class="hide-sm">Placed</th>
                    <th>Status</th>
                    <th class="num">Total</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (order of p.data; track order.id) {
                    <tr>
                      <td><a [routerLink]="['/orders', order.id]">#{{ order.id.slice(0, 8) }}</a></td>
                      <td class="hide-sm" [title]="order.userId">{{ order.userId.slice(0, 8) }}</td>
                      <td class="hide-sm">{{ order.createdAt | date: 'medium' }}</td>
                      <td><span class="badge" [class]="order.status">{{ order.status }}</span></td>
                      <td class="num">{{ order.total | currency }}</td>
                      <td>
                        <div class="row-actions">
                          @for (next of nextOf(order); track next) {
                            <button
                              type="button"
                              class="btn small"
                              [class.danger]="next === 'cancelled'"
                              [disabled]="busyId() !== null"
                              (click)="change(order, next)"
                            >
                              {{ label(next) }}
                            </button>
                          } @empty {
                            <span class="muted">Final</span>
                          }
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <nav class="pagination" aria-label="Pagination">
              <a
                class="btn secondary small"
                routerLink="/admin/orders"
                [queryParams]="{ page: p.pagination.page - 1, status: statusFilter() }"
                [style.pointer-events]="p.pagination.page <= 1 ? 'none' : null"
                [style.opacity]="p.pagination.page <= 1 ? 0.5 : null"
                [attr.aria-disabled]="p.pagination.page <= 1"
                >← Newer</a
              >
              <span>Page {{ p.pagination.page }} of {{ p.pagination.totalPages }} · {{ p.pagination.total }} orders</span>
              <a
                class="btn secondary small"
                routerLink="/admin/orders"
                [queryParams]="{ page: p.pagination.page + 1, status: statusFilter() }"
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
  styles: `
    .toolbar {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      margin-bottom: 1rem;
    }
    .toolbar label {
      font-weight: 600;
    }
    .toolbar select {
      padding: 0.4rem 0.6rem;
      border: 1px solid var(--border);
      border-radius: 8px;
      font: inherit;
      background: #fff;
    }
    .row-actions {
      display: flex;
      gap: 0.4rem;
      flex-wrap: wrap;
    }
  `,
})
export class AdminOrdersComponent {
  private readonly orders = inject(OrderService);
  private readonly router = inject(Router);

  protected readonly statuses = ORDER_STATUSES;

  /** From the URL: /admin/orders?page=2&status=pending (bound by withComponentInputBinding). */
  readonly page = input<string | undefined>();
  readonly status = input<string | undefined>();

  protected readonly currentPage = computed(() => {
    const n = Number.parseInt(this.page() ?? '1', 10);
    return Number.isFinite(n) && n >= 1 ? n : 1;
  });
  /** Anything that is not a real status in the URL is ignored (never sent to the API). */
  protected readonly statusFilter = computed<OrderStatus | undefined>(() => {
    const s = this.status();
    return isOrderStatus(s) ? s : undefined;
  });

  private readonly reloadTick = signal(0);
  protected readonly state = signal<State>({ status: 'loading' });
  protected readonly busyId = signal<string | null>(null);
  protected readonly message = signal<{ kind: 'success' | 'error'; text: string } | null>(null);

  protected readonly readyPage = computed(() => {
    const s = this.state();
    return s.status === 'ready' ? s.page : null;
  });
  protected readonly errorMessage = computed(() => {
    const s = this.state();
    return s.status === 'error' ? s.message : '';
  });

  constructor() {
    toObservable(computed(() => [this.currentPage(), this.statusFilter(), this.reloadTick()] as const))
      .pipe(
        switchMap(([page, status]) =>
          this.orders.listAll(page, 10, status).pipe(
            map((result): State => ({ status: 'ready', page: result })),
            catchError((err) => of<State>({ status: 'error', message: parseError(err).message })),
            startWith<State>({ status: 'loading' }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((s) => this.state.set(s));
  }

  nextOf(order: Order): OrderStatus[] {
    return nextStatuses(order.status);
  }

  label(status: OrderStatus): string {
    return BUTTON_LABEL[status];
  }

  setFilter(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    void this.router.navigate(['/admin/orders'], { queryParams: { status: value || null, page: 1 } });
  }

  change(order: Order, next: OrderStatus): void {
    if (this.busyId() !== null) return;
    if (
      next === 'cancelled' &&
      !window.confirm(`Cancel order #${order.id.slice(0, 8)}? The reserved stock will be returned and this cannot be undone.`)
    ) {
      return;
    }

    this.busyId.set(order.id);
    this.message.set(null);
    this.orders.updateStatus(order.id, next).subscribe({
      next: (updated) => {
        this.message.set({ kind: 'success', text: `Order #${updated.id.slice(0, 8)} is now ${updated.status}.` });
        this.busyId.set(null);
        this.reload();
      },
      error: (err) => {
        const e = parseError(err);
        this.message.set({ kind: 'error', text: e.message });
        this.busyId.set(null);
        // 409 = someone else changed it first, 404 = gone: show the real current state.
        this.reload();
      },
    });
  }

  private reload(): void {
    this.reloadTick.update((n) => n + 1);
  }
}
