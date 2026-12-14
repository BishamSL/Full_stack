import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { authInterceptor } from './auth.interceptor';

const API = environment.apiUrl;
const user = { id: 'u1', name: 'Ada', email: 'ada@example.com', role: 'customer' as const, createdAt: '' };
const unauthorized = { status: 401, statusText: 'Unauthorized' };

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let auth: AuthService;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);

    // Log in so the service holds an access token ("old-token").
    auth.login({ email: 'ada@example.com', password: 'secret123' }).subscribe();
    httpMock.expectOne(`${API}/api/users/login`).flush({ accessToken: 'old-token', user });
  });

  afterEach(() => httpMock.verify());

  it('adds the Bearer token and credentials to calls to our API', () => {
    http.get(`${API}/api/orders`).subscribe();
    const req = httpMock.expectOne(`${API}/api/orders`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer old-token');
    expect(req.request.withCredentials).toBeTrue();
    req.flush({});
  });

  it('never sends the token to other origins', () => {
    http.get('https://third-party.example/data').subscribe();
    const req = httpMock.expectOne('https://third-party.example/data');
    expect(req.request.headers.has('Authorization')).toBeFalse();
    expect(req.request.withCredentials).toBeFalse();
    req.flush({});
  });

  it('on 401 refreshes once and replays the request with the new token', () => {
    let result: unknown;
    http.get(`${API}/api/orders`).subscribe((r) => (result = r));

    httpMock.expectOne(`${API}/api/orders`).flush({ error: 'Token expired' }, unauthorized);
    httpMock.expectOne(`${API}/api/users/refresh`).flush({ accessToken: 'new-token', user });

    const retry = httpMock.expectOne(`${API}/api/orders`);
    expect(retry.request.headers.get('Authorization')).toBe('Bearer new-token');
    retry.flush({ ok: true });

    expect(result).toEqual({ ok: true });
    expect(auth.getAccessToken()).toBe('new-token');
  });

  it('two simultaneous 401s share ONE refresh call (refresh tokens rotate)', () => {
    const results: unknown[] = [];
    http.get(`${API}/api/orders`).subscribe((r) => results.push(r));
    http.get(`${API}/api/orders/abc`).subscribe((r) => results.push(r));

    httpMock.expectOne(`${API}/api/orders`).flush({}, unauthorized);
    httpMock.expectOne(`${API}/api/orders/abc`).flush({}, unauthorized);

    // expectOne fails if a second refresh request was made.
    httpMock.expectOne(`${API}/api/users/refresh`).flush({ accessToken: 'new-token', user });

    httpMock.expectOne(`${API}/api/orders`).flush({ n: 1 });
    httpMock.expectOne(`${API}/api/orders/abc`).flush({ n: 2 });
    expect(results.length).toBe(2);
  });

  it('when the refresh fails: clears the session, goes to /login, and reports the original error', () => {
    let status = 0;
    http.get(`${API}/api/orders`).subscribe({ error: (e) => (status = e.status) });

    httpMock.expectOne(`${API}/api/orders`).flush({}, unauthorized);
    httpMock.expectOne(`${API}/api/users/refresh`).flush({ error: 'Invalid refresh token' }, unauthorized);

    expect(status).toBe(401);
    expect(auth.isLoggedIn()).toBeFalse();
    expect(auth.getAccessToken()).toBeNull();
    const [commands] = (router.navigate as jasmine.Spy).calls.mostRecent().args;
    expect(commands).toEqual(['/login']);
  });

  it('does not try to refresh when login itself returns 401 (wrong password)', () => {
    let status = 0;
    http.post(`${API}/api/users/login`, {}).subscribe({ error: (e) => (status = e.status) });
    httpMock.expectOne(`${API}/api/users/login`).flush({ error: 'Invalid credentials' }, unauthorized);
    expect(status).toBe(401);
    httpMock.expectNone(`${API}/api/users/refresh`);
  });

  it('does not retry a request more than once', () => {
    let status = 0;
    http.get(`${API}/api/orders`).subscribe({ error: (e) => (status = e.status) });
    httpMock.expectOne(`${API}/api/orders`).flush({}, unauthorized);
    httpMock.expectOne(`${API}/api/users/refresh`).flush({ accessToken: 'new-token', user });
    // The replay is rejected again -> surfaces to the caller, no further refresh attempts.
    httpMock.expectOne(`${API}/api/orders`).flush({}, unauthorized);
    expect(status).toBe(401);
    httpMock.expectNone(`${API}/api/users/refresh`);
  });
});
