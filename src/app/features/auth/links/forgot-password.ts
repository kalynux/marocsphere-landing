import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { AccountLinksService } from '@core/auth/account-links.service';
import { AuthCard } from '@shared/components/auth-card/auth-card';
import { FieldError } from '@shared/components/field-error/field-error';
import { FormError } from '@shared/components/form-error/form-error';
import { WaitLock } from '@shared/utils/wait-lock';
import { markRefused } from '@shared/utils/form-checks';

/** Asks for the link that gives a new password. It never says whether the address has an account. */
@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe, AuthCard, FieldError, FormError],
  template: `
    <app-auth-card heading="PASSWORD_RESET.FORGOT_TITLE">
      @if (sentTo(); as email) {
        <p class="text-sm mb-3" role="status">{{ 'PASSWORD_RESET.SENT' | translate: { email } }}</p>
        <p class="text-sm text-muted-foreground mb-6">{{ 'PASSWORD_RESET.SPAM' | translate }}</p>
      } @else {
        <p class="text-sm text-muted-foreground mb-5">{{ 'PASSWORD_RESET.FORGOT_TEXT' | translate }}</p>
        <form [formGroup]="form" (ngSubmit)="send()" class="flex flex-col gap-4" novalidate>
          <label class="flex flex-col gap-1 text-xs font-semibold">{{ 'LOGIN.EMAIL' | translate }}
            <input type="email" formControlName="email" autocomplete="email" class="px-3 py-2.5 rounded-xl border border-border bg-background text-sm font-normal" />
            <app-field-error [control]="form.controls.email" />
          </label>
          <button type="submit" [disabled]="sending() || lock.locked()" class="px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold disabled:opacity-60">
            {{ (sending() ? 'PASSWORD_RESET.SENDING' : 'PASSWORD_RESET.SEND') | translate }}
          </button>
          <app-form-error [text]="error()" />
          @if (lock.locked()) { <p class="text-sm text-muted-foreground">{{ 'PASSWORD_RESET.SPAM' | translate }}</p> }
        </form>
      }
      <p class="text-sm mt-5 text-center"><a routerLink="/login" class="text-primary font-semibold hover:underline">{{ 'PASSWORD_RESET.BACK_TO_SIGN_IN' | translate }}</a></p>
    </app-auth-card>
  `,
})
export class ForgotPassword {
  private readonly links = inject(AccountLinksService);
  private readonly texts = inject(ErrorTexts);

  readonly form = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email, Validators.maxLength(254)] }),
  });
  readonly sending = signal(false);
  readonly sentTo = signal('');
  readonly error = signal('');
  readonly lock = new WaitLock(inject(DestroyRef));

  send(): void {
    if (this.form.invalid || this.sending()) {
      this.form.markAllAsTouched();
      return;
    }
    const email = this.form.getRawValue().email.trim();
    this.sending.set(true);
    this.error.set('');
    this.links.askPasswordReset(email).subscribe({
      next: () => {
        this.sending.set(false);
        this.sentTo.set(email);
      },
      error: (err: unknown) => {
        this.sending.set(false);
        const e = ApiError.from(err);
        if (e.code === 'VALIDATION_ERROR' && markRefused(this.form, e.fields)) return;
        if (e.code === 'RATE_LIMITED') this.lock.lock(e.retryAfterSeconds);
        this.error.set(this.texts.of(e));
      },
    });
  }
}
