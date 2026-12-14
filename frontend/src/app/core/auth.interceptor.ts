import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';

import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

// These endpoints never need a Bearer token, and a 401 from them must NOT trigger a refresh
// (a wrong password is not an expired session, and refresh-failing-with-refresh would loop).
const AUTH_PATHS = ['/api/users/login', '/api/users/register', '/api/users/refresh', '/api/users/logout'];

/**
 * One place for a cross-cutting concern: every call to OUR API
 *  - sends cookies (withCredentials, needed for the refresh cookie) and the Bearer access token;
 *  - on 401 refreshes the token once and replays the request, so users never see expiry.
 * Requests to any other origin are left untouched (never leak the token to third parties).
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) return next(req);

  const auth = inject(AuthService);
  const router = inject(Router);
  const isAuthEndpoint = AUTH_PATHS.some((p) => req.url.endsWith(p));

  const prepare = (r: HttpRequest<unknown>, token: string | null) =>
    r.clone({
      withCredentials: true,
      setHeaders: token ? { Authorization: `Bearer ${token}` } : {},
    });

  return next(prepare(req, isAuthEndpoint ? null : auth.getAccessToken())).pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse) || err.status !== 401 || isAuthEndpoint) {
        return throwError(() => err);
      }

      return auth.refresh().pipe(
        // Refresh failed -> the session is really over: clean up and go to the login page.
        catchError(() => {
          auth.clearSession();
          void router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
          return throwError(() => err);
        }),
        // Refresh worked -> replay the original request once with the new token.
        switchMap((token) => next(prepare(req, token))),
      );
    }),
  );
};
