import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';

import { environment } from '../../environments/environment';
import { adminGuard } from './admin.guard';
import { AuthService } from './auth.service';

describe('adminGuard', () => {
  let auth: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  const run = () => TestBed.runInInjectionContext(() => adminGuard({} as never, {} as never));

  const loginAs = (role: 'admin' | 'customer') => {
    auth.login({ email: 'x@example.com', password: 'secret123' }).subscribe();
    httpMock.expectOne(`${environment.apiUrl}/api/users/login`).flush({
      accessToken: 't',
      user: { id: 'u', name: 'X', email: 'x@example.com', role, createdAt: '' },
    });
  };

  it('lets admins in', () => {
    loginAs('admin');
    expect(run()).toBeTrue();
  });

  it('sends customers to /products', () => {
    loginAs('customer');
    const result = run() as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/products');
  });

  it('sends anonymous visitors away too', () => {
    const result = run() as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/products');
  });
});
