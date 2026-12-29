import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { AccountLinksService } from '@core/auth/account-links.service';
import { Session } from '@core/auth/session';
import { EmailChange } from '@core/models/account';
import { FieldError } from '@shared/components/field-error/field-error';
import { FormError } from '@shared/components/form-error/form-error';
import { DateTimePipe } from '@shared/pipes/date-time.pipe';
import { WaitLock } from '@shared/utils/wait-lock';
import { markRefused } from '@shared/utils/form-checks';

/** The address of the account: the form that changes it, and the change that waits for its link. */
@Component({
  selector: 'app-email-change',
  imports: [ReactiveFormsModule, TranslatePipe, FieldError, FormError, DateTimePipe],
  template: `
    <section class="bg-card border border-border rounded-3xl p-6 shadow-sm flex flex-col gap-4 max-w-lg">
      <div>
        <h2 class="font-heading font-bold text-lg">{{ 'EMAIL_CHANGE.TITLE' | translate }}</h2>
        <p class="text-sm text-muted-foreground mt-1">{{ 'EMAIL_CHANGE.CURRENT' | translate }} <strong class="text-foreground break-all">{{ user()?.email }}</strong></p>
      </div>

      @if (waiting(); as change) {
        <div class="p-4 rounded-2xl border border-sky-200 bg-sky-50 text-sky-950 text-sm flex flex-col gap-2" role="status">
          <p>{{ 'EMAIL_CHANGE.WAITING' | translate: { email: change.newEmail } }}</p>
          <p class="text-xs">{{ 'EMAIL_CHANGE.WAITING_UNTIL' | translate: { time: (change.expiresAt | msDateTime) } }}</p>
          <button type="button" (click)="cancel()" [disabled]="busy()" class="self-start underline font-semibold text-xs disabled:opacity-60">{{ 'EMAIL_CHANGE.CANCEL' | translate }}</button>
        </div>
      }

      <form [formGroup]="form" (ngSubmit)="ask()" class="flex flex-col gap-4" novalidate>
        <label class="flex flex-col gap-1 text-xs font-semibold">{{ 'EMAIL_CHANGE.NEW_EMAIL' | translate }}
          <input formControlName="newEmail" type="email" autocomplete="email" class="px-3 py-2.5 rounded-xl border border-border bg-background text-sm font-normal" />
          <app-field-error [control]="form.controls.newEmail" />
        </label>
        <label class="flex flex-col gap-1 text-xs font-semibold">{{ 'CLIENT_PROFILE.CURRENT_PASSWORD' | translate }}
          <input formControlName="currentPassword" type="password" autocomplete="current-password" class="px-3 py-2.5 rounded-xl border border-border bg-background text-sm font-normal" />
          <app-field-error [control]="form.controls.currentPassword" />
        </label>
        <app-form-error [text]="error()" />
        <button type="submit" [disabled]="busy() || lock.locked()" class="self-end px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-60">
          {{ (waiting() ? 'EMAIL_CHANGE.SEND_AGAIN' : 'EMAIL_CHANGE.SEND') | translate }}
        </button>
      </form>
    </section>
  `,
})
export class EmailChangeForm implements OnInit {
  private readonly links = inject(AccountLinksService);
  private readonly texts = inject(ErrorTexts);
  protected readonly user = inject(Session).user;

  readonly waiting = signal<EmailChange | null>(null);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly lock = new WaitLock(inject(DestroyRef));
  readonly form = inject(FormBuilder).nonNullable.group({
    newEmail: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    currentPassword: ['', [Validators.required, Validators.maxLength(200)]],
  });

  ngOnInit(): void {
    this.links.waitingChange().subscribe({ next: (c) => this.show(c), error: () => undefined });
  }

  ask(): void {
    if (this.form.invalid || this.busy()) {
      this.form.markAllAsTouched();
      return;
    }
    const { newEmail, currentPassword } = this.form.getRawValue();
    this.busy.set(true);
    this.error.set('');
    this.links.askChange(newEmail.trim(), currentPassword).subscribe({
      next: (change) => {
        this.busy.set(false);
        this.form.reset({ newEmail: change.newEmail ?? '', currentPassword: '' });
        this.waiting.set(change);
      },
      error: (err: unknown) => {
        this.busy.set(false);
        const e = ApiError.from(err);
        if (e.code === 'VALIDATION_ERROR' && markRefused(this.form, e.fields)) return;
        if (e.code === 'RATE_LIMITED') this.lock.lock(e.retryAfterSeconds);
        this.error.set(
          this.texts.of(e, {
            AUTH_WRONG_PASSWORD: 'EMAIL_CHANGE.ERROR.AUTH_WRONG_PASSWORD',
            EMAIL_UNCHANGED: 'EMAIL_CHANGE.ERROR.EMAIL_UNCHANGED',
            AUTH_EMAIL_TAKEN: 'EMAIL_CHANGE.ERROR.AUTH_EMAIL_TAKEN',
          }),
        );
      },
    });
  }

  cancel(): void {
    this.busy.set(true);
    this.error.set('');
    this.links.cancelChange().subscribe({
      next: () => {
        this.busy.set(false);
        this.waiting.set(null);
        this.form.reset();
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.error.set(this.texts.of(err));
      },
    });
  }

  private show(change: EmailChange): void {
    if (!change.newEmail) return;
    this.waiting.set(change);
    this.form.controls.newEmail.setValue(change.newEmail);
  }
}
