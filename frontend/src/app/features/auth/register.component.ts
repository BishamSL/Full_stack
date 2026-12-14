import { Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';

import { AuthService } from '../../core/auth.service';
import { parseError } from '../../core/error.util';
import { safeReturnUrl } from './return-url';

type Field = 'name' | 'email' | 'password';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <h1>Create an account</h1>
    <form class="form card" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      @if (error()) {
        <div class="alert error" role="alert">{{ error() }}</div>
      }

      <div class="field">
        <label for="name">Name</label>
        <input id="name" type="text" formControlName="name" autocomplete="name" [class.invalid]="invalid('name')" />
        @if (invalid('name')) {
          <div class="field-error">{{ message('name') }}</div>
        }
      </div>

      <div class="field">
        <label for="email">Email</label>
        <input id="email" type="email" formControlName="email" autocomplete="email" [class.invalid]="invalid('email')" />
        @if (invalid('email')) {
          <div class="field-error">{{ message('email') }}</div>
        }
      </div>

      <div class="field">
        <label for="password">Password</label>
        <input id="password" type="password" formControlName="password" autocomplete="new-password"
               [class.invalid]="invalid('password')" />
        @if (invalid('password')) {
          <div class="field-error">{{ message('password') }}</div>
        }
      </div>

      <button class="btn" type="submit" [disabled]="submitting()">
        {{ submitting() ? 'Creating account…' : 'Register' }}
      </button>
      <p class="muted">Already registered? <a routerLink="/login" [queryParams]="{ returnUrl: returnUrl() }">Log in</a></p>
    </form>
  `,
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly returnUrl = input<string | undefined>();

  // Same rules as the backend (user.validation.js). The server re-validates everything anyway:
  // client validation is for fast feedback, never for security.
  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
  });
  protected readonly submitting = signal(false);
  protected readonly error = signal('');
  /** Messages the server attached to specific fields (400 Validation failed). */
  private readonly serverErrors = signal<Record<string, string>>({});

  invalid(name: Field): boolean {
    const c = this.form.controls[name];
    return (c.invalid && (c.touched || c.dirty)) || !!this.serverErrors()[name];
  }

  message(name: Field): string {
    const c = this.form.controls[name];
    if (c.hasError('required')) return name === 'password' ? 'Choose a password.' : 'This field is required.';
    if (c.hasError('email')) return 'Enter a valid email address.';
    if (c.hasError('minlength')) return 'Password must be at least 8 characters.';
    if (c.hasError('maxlength')) return 'This value is too long.';
    return this.serverErrors()[name] ?? '';
  }

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.submitting()) return;

    this.submitting.set(true);
    this.error.set('');
    this.serverErrors.set({});
    const { name, email, password } = this.form.getRawValue();

    // Register, then log in with the same credentials so the user lands inside the app.
    this.auth
      .register({ name, email, password })
      .pipe(switchMap(() => this.auth.login({ email, password })))
      .subscribe({
        next: () => void this.router.navigateByUrl(safeReturnUrl(this.returnUrl())),
        error: (err) => {
          const e = parseError(err);
          this.serverErrors.set(e.fieldErrors);
          this.error.set(Object.keys(e.fieldErrors).length ? 'Please fix the highlighted fields.' : e.message);
          this.submitting.set(false);
        },
      });
  }
}
