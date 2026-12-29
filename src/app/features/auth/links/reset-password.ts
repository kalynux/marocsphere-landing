import { Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { AccountLinksService } from '@core/auth/account-links.service';
import { Session } from '@core/auth/session';
import { AuthCard } from '@shared/components/auth-card/auth-card';
import { FieldError } from '@shared/components/field-error/field-error';
import { FormError } from '@shared/components/form-error/form-error';
import { NEW_PASSWORD } from '@shared/utils/form-checks';
import { takeHashToken } from '@shared/utils/link-token';

/** `/reset-password#token=…`, the address written in the mails: never rename it. */
@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe, AuthCard, FieldError, FormError],
  template: `
    <app-auth-card heading="PASSWORD_RESET.TITLE">
      @switch (state()) {
        @case ('done') {
          <p class="text-sm mb-6" role="status">{{ 'PASSWORD_RESET.DONE' | translate }}</p>
          <a routerLink="/login" class="block text-center px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold">{{ 'LOGIN.SUBMIT' | translate }}</a>
        }
        @case ('invalid') {
          <p class="text-sm mb-6" role="alert">{{ 'PASSWORD_RESET.ERROR.AUTH_RESET_LINK_INVALID' | translate }}</p>
          <a routerLink="/forgot-password" class="block text-center px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold">{{ 'PASSWORD_RESET.ASK_NEW' | translate }}</a>
        }
        @default {
          <form [formGroup]="form" (ngSubmit)="save()" class="flex flex-col gap-4" novalidate>
            <label class="flex flex-col gap-1 text-xs font-semibold">{{ 'PASSWORD_RESET.NEW_PASSWORD' | translate }}
              <input type="password" formControlName="newPassword" autocomplete="new-password" class="px-3 py-2.5 rounded-xl border border-border bg-background text-sm font-normal" />
              <span class="text-[11px] font-normal text-muted-foreground">{{ 'CLIENT_PROFILE.PASSWORD_RULE' | translate }}</span>
              <app-field-error [control]="form.controls.newPassword" />
            </label>
            <button type="submit" [disabled]="state() === 'saving'" class="px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold disabled:opacity-60">
              {{ (state() === 'saving' ? 'PASSWORD_RESET.SAVING' : 'PASSWORD_RESET.SAVE') | translate }}
            </button>
            <app-form-error [text]="error()" />
          </form>
        }
      }
    </app-auth-card>
  `,
})
export class ResetPassword implements OnInit {
  private readonly links = inject(AccountLinksService);
  private readonly session = inject(Session);
  private readonly texts = inject(ErrorTexts);

  private token = '';
  readonly form = new FormGroup({ newPassword: new FormControl('', { nonNullable: true, validators: NEW_PASSWORD }) });
  readonly state = signal<'ready' | 'saving' | 'done' | 'invalid'>('ready');
  readonly error = signal('');

  ngOnInit(): void {
    this.token = takeHashToken();
    if (!this.token) this.state.set('invalid');
  }

  save(): void {
    if (this.form.invalid || this.state() === 'saving') {
      this.form.markAllAsTouched();
      return;
    }
    this.state.set('saving');
    this.error.set('');
    this.links.resetPassword(this.token, this.form.getRawValue().newPassword).subscribe({
      next: () => {
        this.state.set('done');
        // A session of another account may be open in this browser: the sign-in must be for this one.
        if (this.session.status() !== 'signed-out') this.session.logout().subscribe({ error: () => undefined });
      },
      error: (err: unknown) => {
        const e = ApiError.from(err);
        const badPassword = e.code === 'VALIDATION_ERROR' && !!e.fields['newPassword'];
        if (e.code === 'AUTH_RESET_LINK_INVALID' || (e.code === 'VALIDATION_ERROR' && !badPassword)) {
          this.state.set('invalid');
          return;
        }
        this.state.set('ready');
        this.error.set(badPassword ? 'CLIENT_PROFILE.PASSWORD_RULE' : this.texts.of(e));
      },
    });
  }
}
