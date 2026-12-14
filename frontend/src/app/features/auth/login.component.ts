import { Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth.service';
import { parseError } from '../../core/error.util';
import { safeReturnUrl } from './return-url';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <h1>Log in</h1>
    <form class="form card" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      @if (error()) {
        <div class="alert error" role="alert">{{ error() }}</div>
      }

      <div class="field">
        <label for="email">Email</label>
        <input id="email" type="email" formControlName="email" autocomplete="email"
               [class.invalid]="showError('email')" />
        @if (showError('email')) {
          <div class="field-error">Enter a valid email address.</div>
        }
      </div>

      <div class="field">
        <label for="password">Password</label>
        <input id="password" type="password" formControlName="password" autocomplete="current-password"
               [class.invalid]="showError('password')" />
        @if (showError('password')) {
          <div class="field-error">Enter your password.</div>
        }
      </div>

      <button class="btn" type="submit" [disabled]="submitting()">
        {{ submitting() ? 'Logging in…' : 'Log in' }}
      </button>
      <p class="muted">No account? <a routerLink="/register" [queryParams]="{ returnUrl: returnUrl() }">Register</a></p>
    </form>
  `,
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** From ?returnUrl=… (set by the guard / interceptor). Validated before use. */
  readonly returnUrl = input<string | undefined>();

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });
  protected readonly submitting = signal(false);
  protected readonly error = signal('');

  showError(name: 'email' | 'password'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.submitting()) return;

    this.submitting.set(true);
    this.error.set('');
    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => void this.router.navigateByUrl(safeReturnUrl(this.returnUrl())),
      error: (err) => {
        const e = parseError(err);
        // The server answers 401 "Invalid credentials" for both unknown email and wrong password.
        this.error.set(e.status === 401 ? 'Wrong email or password.' : e.message);
        this.submitting.set(false);
      },
    });
  }
}
