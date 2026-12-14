import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from './auth.service';

/**
 * Hides admin pages from everyone else. Like every guard this is only UX: the API checks the
 * admin role on each request (403 for customers), so editing this file in the browser gains nothing.
 * Use after authGuard (anonymous users are sent to /login first).
 */
export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.isAdmin() ? true : router.createUrlTree(['/products']);
};
