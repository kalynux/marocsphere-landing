import { Component, DestroyRef, inject, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { Session } from '@core/auth/session';
import { Account } from '@core/models/account';
import { WaitLock } from '@shared/utils/wait-lock';
import { FieldError } from '../field-error/field-error';

/** Email and password: the sign-in page, and the pages that need somebody signed in to go on. */
@Component({
  selector: 'app-sign-in-form',
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe, FieldError],
  templateUrl: './sign-in-form.html',
  styleUrl: './sign-in-form.css',
})
export class SignInForm {
  private readonly session = inject(Session);
  private readonly texts = inject(ErrorTexts);

  readonly signedIn = output<Account>();
  readonly sending = signal(false);
  readonly error = signal('');
  readonly lock = new WaitLock(inject(DestroyRef));

  readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    password: ['', Validators.required],
  });

  constructor() {
    // The wait after wrong passwords is per address: another one may be tried.
    this.form.controls.email.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.lock.open());
  }

  send(): void {
    if (this.sending() || this.lock.locked()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.sending.set(true);
    this.error.set('');
    const { email, password } = this.form.getRawValue();
    this.session.login(email.trim(), password).subscribe({
      next: (user) => {
        this.sending.set(false);
        this.signedIn.emit(user);
      },
      error: (err: unknown) => {
        this.sending.set(false);
        const e = ApiError.from(err);
        if (e.code === 'RATE_LIMITED') this.lock.lock(e.retryAfterSeconds);
        this.error.set(
          this.texts.of(e, {
            AUTH_INVALID_CREDENTIALS: 'LOGIN.ERROR_INVALID_CREDENTIALS',
            VALIDATION_ERROR: 'LOGIN.ERROR_INVALID_CREDENTIALS',
            AUTH_ACCOUNT_SUSPENDED: 'LOGIN.ERROR_SUSPENDED',
            AUTH_ROLE_NO_DASHBOARD: 'LOGIN.ERROR_NO_DASHBOARD',
          }),
        );
      },
    });
  }
}
