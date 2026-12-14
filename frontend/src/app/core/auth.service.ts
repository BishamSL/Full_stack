import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, firstValueFrom, map, of, shareReplay, tap } from 'rxjs';

import { environment } from '../../environments/environment';
import { AuthResponse, User } from './models';

const API = `${environment.apiUrl}/api/users`;

// Not a secret and not security: just a hint that this browser logged in before, so a first-time
// visitor does not fire a pointless (and console-noisy) /refresh call on every page load.
const SESSION_HINT_KEY = 'ecom.session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  // The access token lives ONLY in this variable (memory). Not in localStorage/sessionStorage:
  // anything JavaScript can read, an XSS bug can steal. It disappears on reload and is re-created
  // from the httpOnly refresh cookie by restoreSession().
  private accessToken: string | null = null;
  private refreshInFlight: Observable<string> | null = null;

  private readonly userSignal = signal<User | null>(null);
  readonly user = this.userSignal.asReadonly();
  readonly isLoggedIn = computed(() => this.userSignal() !== null);
  readonly isAdmin = computed(() => this.userSignal()?.role === 'admin');

  getAccessToken(): string | null {
    return this.accessToken;
  }

  register(body: { name: string; email: string; password: string }): Observable<User> {
    return this.http.post<User>(`${API}/register`, body);
  }

  login(body: { email: string; password: string }): Observable<User> {
    return this.http.post<AuthResponse>(`${API}/login`, body).pipe(
      tap((res) => this.setSession(res)),
      map((res) => res.user),
    );
  }

  /** Revokes the server-side session (refresh-token family) and forgets everything locally. */
  logout(): Observable<void> {
    return this.http.post<void>(`${API}/logout`, {}).pipe(
      catchError(() => of(undefined)), // even if the server is unreachable we still log out locally
      map(() => undefined),
      finalize(() => this.clearSession()),
    );
  }

  /**
   * Gets a new access token using the refresh cookie. Single-flight: if several requests get a 401
   * at the same moment they all share ONE refresh call. This matters because refresh tokens rotate:
   * sending the same cookie twice would look like token theft and revoke the whole session.
   */
  refresh(): Observable<string> {
    if (!this.refreshInFlight) {
      this.refreshInFlight = this.http.post<AuthResponse>(`${API}/refresh`, {}).pipe(
        tap((res) => this.setSession(res)),
        map((res) => res.accessToken),
        finalize(() => (this.refreshInFlight = null)),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }
    return this.refreshInFlight;
  }

  /** Called once before the app renders, so a page reload does not log the user out. */
  async restoreSession(): Promise<void> {
    if (!this.hasSessionHint()) return;
    try {
      await firstValueFrom(this.refresh());
    } catch {
      this.clearSession(); // cookie missing/expired/revoked -> simply anonymous
    }
  }

  /** Forget the session locally (used on logout and when a refresh fails). */
  clearSession(): void {
    this.accessToken = null;
    this.userSignal.set(null);
    try {
      localStorage.removeItem(SESSION_HINT_KEY);
    } catch {
      /* storage unavailable: nothing to clean */
    }
  }

  private setSession(res: AuthResponse): void {
    this.accessToken = res.accessToken;
    this.userSignal.set(res.user);
    try {
      localStorage.setItem(SESSION_HINT_KEY, '1');
    } catch {
      /* private mode etc.: the hint is optional */
    }
  }

  private hasSessionHint(): boolean {
    try {
      return localStorage.getItem(SESSION_HINT_KEY) === '1';
    } catch {
      return false;
    }
  }
}
