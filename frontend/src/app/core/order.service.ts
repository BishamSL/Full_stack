import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { Order, OrderStatus, Page } from './models';

const API = `${environment.apiUrl}/api/orders`;

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);

  /** Only ids and quantities are sent. Prices, names and totals are computed by the server. */
  create(items: Array<{ productId: string; quantity: number }>): Observable<Order> {
    return this.http.post<Order>(API, { items });
  }

  list(page = 1, limit = 10): Observable<Page<Order>> {
    const params = new HttpParams().set('page', page).set('limit', limit);
    return this.http.get<Page<Order>>(API, { params });
  }

  /** Admin only (the API answers 403 to customers): every customer's orders, optionally by status. */
  listAll(page = 1, limit = 10, status?: OrderStatus): Observable<Page<Order>> {
    let params = new HttpParams().set('page', page).set('limit', limit);
    if (status) params = params.set('status', status);
    return this.http.get<Page<Order>>(`${API}/all`, { params });
  }

  /** Admin only. The server checks the transition and answers 409 if it is not allowed. */
  updateStatus(id: string, status: OrderStatus): Observable<Order> {
    return this.http.patch<Order>(`${API}/${encodeURIComponent(id)}/status`, { status });
  }

  get(id: string): Observable<Order> {
    return this.http.get<Order>(`${API}/${encodeURIComponent(id)}`);
  }
}
