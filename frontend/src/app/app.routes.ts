import { Routes } from '@angular/router';

import { adminGuard } from './core/admin.guard';
import { authGuard, guestGuard } from './core/auth.guard';

// Every page is lazy-loaded: its code is downloaded only when the user first visits it.
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'products' },
  {
    path: 'products',
    title: 'Products',
    loadComponent: () => import('./features/products/product-list.component').then((m) => m.ProductListComponent),
  },
  {
    path: 'login',
    title: 'Log in',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    title: 'Register',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'cart',
    title: 'Cart',
    loadComponent: () => import('./features/cart/cart.component').then((m) => m.CartComponent),
  },
  {
    path: 'orders',
    title: 'My orders',
    canActivate: [authGuard],
    loadComponent: () => import('./features/orders/order-list.component').then((m) => m.OrderListComponent),
  },
  {
    path: 'orders/:id',
    title: 'Order details',
    canActivate: [authGuard],
    loadComponent: () => import('./features/orders/order-detail.component').then((m) => m.OrderDetailComponent),
  },
  {
    path: 'admin/orders',
    title: 'Admin · All orders',
    canActivate: [authGuard, adminGuard],
    loadComponent: () => import('./features/admin/admin-orders.component').then((m) => m.AdminOrdersComponent),
  },
  { path: '**', redirectTo: 'products' },
];
