import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { Page, Product } from './models';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);

  list(page = 1, limit = 12): Observable<Page<Product>> {
    const params = new HttpParams().set('page', page).set('limit', limit);
    return this.http.get<Page<Product>>(`${environment.apiUrl}/api/products`, { params });
  }
}
