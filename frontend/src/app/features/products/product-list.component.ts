import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';

import { CartService } from '../../core/cart.service';
import { parseError } from '../../core/error.util';
import { Page, Product } from '../../core/models';
import { ProductService } from '../../core/product.service';

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; page: Page<Product> };

const PAGE_SIZE = 12;

@Component({
  selector: 'app-product-list',
  imports: [CurrencyPipe, RouterLink],
  template: `
    <h1>Products</h1>

    @switch (state().status) {
      @case ('loading') {
        <p class="muted" role="status">Loading products…</p>
      }
      @case ('error') {
        <div class="alert error" role="alert">
          {{ errorMessage() }}
          <button type="button" class="btn secondary small" (click)="reload()">Try again</button>
        </div>
      }
      @case ('ready') {
        @if (readyPage(); as p) {
          @if (p.data.length === 0) {
            <div class="card empty">
              <p>
                @if (currentPage() > 1) { There are no products on this page. } @else { No products yet. }
              </p>
              @if (currentPage() > 1) {
                <a class="btn secondary" routerLink="/products" [queryParams]="{ page: 1 }">Back to page 1</a>
              }
            </div>
          } @else {
            <div class="grid">
              @for (product of p.data; track product.id) {
                <article class="card product">
                  <h2>{{ product.name }}</h2>
                  @if (product.category) {
                    <span class="muted">{{ product.category }}</span>
                  }
                  <p class="muted">{{ product.description }}</p>
                  <span class="spacer"></span>
                  <div class="price">{{ product.price | currency }}</div>
                  <div>
                    @if (product.stock === 0) {
                      <span class="badge out">Out of stock</span>
                    } @else if (product.stock <= 5) {
                      <span class="badge low">Only {{ product.stock }} left</span>
                    } @else {
                      <span class="badge ok">In stock</span>
                    }
                  </div>
                  <button type="button" class="btn" [disabled]="product.stock === 0" (click)="add(product)">
                    Add to cart
                  </button>
                </article>
              }
            </div>

            <nav class="pagination" aria-label="Pagination">
              <a
                class="btn secondary small"
                [class.disabled]="p.pagination.page <= 1"
                [attr.aria-disabled]="p.pagination.page <= 1"
                routerLink="/products"
                [queryParams]="{ page: p.pagination.page - 1 }"
                [style.pointer-events]="p.pagination.page <= 1 ? 'none' : null"
                [style.opacity]="p.pagination.page <= 1 ? 0.5 : null"
                >← Previous</a
              >
              <span>Page {{ p.pagination.page }} of {{ p.pagination.totalPages }}</span>
              <a
                class="btn secondary small"
                [attr.aria-disabled]="p.pagination.page >= p.pagination.totalPages"
                routerLink="/products"
                [queryParams]="{ page: p.pagination.page + 1 }"
                [style.pointer-events]="p.pagination.page >= p.pagination.totalPages ? 'none' : null"
                [style.opacity]="p.pagination.page >= p.pagination.totalPages ? 0.5 : null"
                >Next →</a
              >
            </nav>
          }
        }
      }
    }

    @if (notice()) {
      <div class="toast" role="status">{{ notice() }}</div>
    }
  `,
})
export class ProductListComponent {
  private readonly products = inject(ProductService);
  private readonly cart = inject(CartService);

  /** Bound from the URL (?page=2) by withComponentInputBinding(). Always a string or undefined. */
  readonly page = input<string | undefined>();
  protected readonly currentPage = computed(() => {
    const n = Number.parseInt(this.page() ?? '1', 10);
    return Number.isFinite(n) && n >= 1 ? n : 1;
  });

  private readonly reloadTick = signal(0);
  protected readonly state = signal<State>({ status: 'loading' });
  protected readonly notice = signal('');
  private noticeTimer: ReturnType<typeof setTimeout> | undefined;

  protected readonly readyPage = computed(() => {
    const s = this.state();
    return s.status === 'ready' ? s.page : null;
  });
  protected readonly errorMessage = computed(() => {
    const s = this.state();
    return s.status === 'error' ? s.message : '';
  });

  constructor() {
    // Whenever the page number (or the retry counter) changes, cancel the old request and load again.
    toObservable(computed(() => [this.currentPage(), this.reloadTick()] as const))
      .pipe(
        switchMap(([page]) =>
          this.products.list(page, PAGE_SIZE).pipe(
            map((result): State => ({ status: 'ready', page: result })),
            catchError((err) => of<State>({ status: 'error', message: parseError(err).message })),
            startWith<State>({ status: 'loading' }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((s) => this.state.set(s));
  }

  reload(): void {
    this.reloadTick.update((n) => n + 1);
  }

  add(product: Product): void {
    const result = this.cart.add(product);
    const messages = {
      added: `Added "${product.name}" to cart`,
      max_quantity: `Maximum available quantity of "${product.name}" is in your cart`,
      out_of_stock: `"${product.name}" is out of stock`,
      cart_full: 'Your cart is full (50 different products)',
    } as const;
    this.showNotice(messages[result]);
  }

  private showNotice(message: string): void {
    this.notice.set(message);
    clearTimeout(this.noticeTimer);
    this.noticeTimer = setTimeout(() => this.notice.set(''), 2500);
  }
}
