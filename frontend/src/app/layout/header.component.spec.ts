import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { environment } from '../../environments/environment';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('logging out clears the session and the cart', () => {
    const httpMock = TestBed.inject(HttpTestingController);
    const auth = TestBed.inject(AuthService);
    const cart = TestBed.inject(CartService);

    auth.login({ email: 'a@example.com', password: 'secret123' }).subscribe();
    httpMock.expectOne(`${environment.apiUrl}/api/users/login`).flush({
      accessToken: 't',
      user: { id: 'u', name: 'Ada', email: 'a@example.com', role: 'customer', createdAt: '' },
    });
    cart.add({ id: 'p', name: 'W', description: '', price: 1, stock: 5, category: null, createdAt: '', updatedAt: '' });

    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Ada');

    fixture.componentInstance.logout();
    httpMock.expectOne(`${environment.apiUrl}/api/users/logout`).flush(null, { status: 204, statusText: 'No Content' });

    expect(auth.isLoggedIn()).toBeFalse();
    expect(auth.getAccessToken()).toBeNull();
    expect(cart.lines()).toEqual([]);
    httpMock.verify();
  });
});
