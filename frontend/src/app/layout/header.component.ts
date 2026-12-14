import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="bar">
      <div class="bar-inner">
        <a class="brand" routerLink="/products">Shop</a>

        <nav aria-label="Main">
          <a routerLink="/products" routerLinkActive="active">Products</a>
          <a routerLink="/cart" routerLinkActive="active">
            Cart @if (cart.count() > 0) { <span class="count" aria-label="items in cart">{{ cart.count() }}</span> }
          </a>
          @if (auth.isLoggedIn()) {
            <a routerLink="/orders" routerLinkActive="active">Orders</a>
          }
          @if (auth.isAdmin()) {
            <a routerLink="/admin/orders" routerLinkActive="active">All orders</a>
          }
        </nav>

        <div class="account">
          @if (auth.user(); as user) {
            <span class="who">
              {{ user.name }} @if (auth.isAdmin()) { <span class="badge">admin</span> }
            </span>
            <button type="button" class="btn secondary small" (click)="logout()">Log out</button>
          } @else {
            <a routerLink="/login" class="btn secondary small">Log in</a>
            <a routerLink="/register" class="btn small">Register</a>
          }
        </div>
      </div>
    </header>
  `,
  styles: `
    .bar {
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      position: sticky;
      top: 0;
      z-index: 5;
    }
    .bar-inner {
      max-width: 1100px;
      margin: 0 auto;
      padding: 0.6rem 1rem;
      display: flex;
      align-items: center;
      gap: 1.25rem;
      flex-wrap: wrap;
    }
    .brand {
      font-weight: 800;
      font-size: 1.2rem;
      color: var(--text);
    }
    nav {
      display: flex;
      gap: 1rem;
      flex: 1;
    }
    nav a {
      color: var(--muted);
      font-weight: 600;
    }
    nav a.active {
      color: var(--primary);
    }
    .count {
      display: inline-block;
      min-width: 1.3rem;
      padding: 0 0.35rem;
      border-radius: 999px;
      background: var(--primary);
      color: #fff;
      font-size: 0.75rem;
      text-align: center;
    }
    .account {
      display: flex;
      align-items: center;
      gap: 0.6rem;
    }
    .who {
      font-weight: 600;
    }
  `,
})
export class HeaderComponent {
  protected readonly auth = inject(AuthService);
  protected readonly cart = inject(CartService);
  private readonly router = inject(Router);

  logout(): void {
    this.auth.logout().subscribe(() => {
      // The cart lives in this browser's localStorage: on a shared computer the next person
      // must not inherit it.
      this.cart.clear();
      void this.router.navigate(['/products']);
    });
  }
}
