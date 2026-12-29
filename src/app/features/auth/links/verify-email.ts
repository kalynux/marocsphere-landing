import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { AccountLinksService } from '@core/auth/account-links.service';
import { AddressConfirmation } from '@core/auth/address-confirmation';
import { Session } from '@core/auth/session';
import { AuthCard } from '@shared/components/auth-card/auth-card';
import { FormError } from '@shared/components/form-error/form-error';
import { ResendConfirmation } from '@shared/components/confirm-address/resend-confirmation';
import { takeHashToken } from '@shared/utils/link-token';

/** `/verify-email#token=…`, the address written in the mails: never rename it. */
@Component({
  selector: 'app-verify-email',
  imports: [RouterLink, TranslatePipe, AuthCard, FormError, ResendConfirmation],
  template: `
    <app-auth-card heading="EMAIL_VERIFICATION.TITLE">
      @switch (state()) {
        @case ('done') {
          <p class="text-sm mb-6" role="status">{{ 'EMAIL_VERIFICATION.DONE' | translate }}</p>
          <a [routerLink]="signedIn() ? '/account' : '/login'" class="block text-center px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold">
            {{ (signedIn() ? 'EMAIL_VERIFICATION.CONTINUE' : 'LOGIN.SUBMIT') | translate }}
          </a>
        }
        @case ('invalid') {
          <p class="text-sm mb-6" role="alert">{{ 'EMAIL_VERIFICATION.ERROR.AUTH_EMAIL_LINK_INVALID' | translate }}</p>
          @if (waiting()) {
            <p class="text-sm"><app-resend-confirmation /></p>
          } @else if (!signedIn()) {
            <p class="text-sm mb-4">{{ 'EMAIL_VERIFICATION.SIGN_IN_FOR_NEW' | translate }}</p>
            <a routerLink="/login" class="block text-center px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold">{{ 'LOGIN.SUBMIT' | translate }}</a>
          } @else {
            <a routerLink="/account" class="underline text-sm font-semibold">{{ 'EMAIL_VERIFICATION.CONTINUE' | translate }}</a>
          }
        }
        @default {
          <p class="text-sm mb-6">{{ 'EMAIL_VERIFICATION.READY' | translate }}</p>
          <button type="button" (click)="confirm()" [disabled]="state() === 'confirming'"
            class="w-full px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold disabled:opacity-60">
            {{ (state() === 'confirming' ? 'EMAIL_VERIFICATION.CONFIRMING' : 'EMAIL_VERIFICATION.CONFIRM') | translate }}
          </button>
          <app-form-error class="block mt-4" [text]="error()" />
        }
      }
    </app-auth-card>
  `,
})
export class VerifyEmail implements OnInit {
  private readonly links = inject(AccountLinksService);
  private readonly session = inject(Session);
  private readonly texts = inject(ErrorTexts);

  private token = '';
  readonly state = signal<'ready' | 'confirming' | 'done' | 'invalid'>('ready');
  readonly error = signal('');
  protected readonly waiting = inject(AddressConfirmation).waiting;
  protected readonly signedIn = () => this.session.status() === 'signed-in';

  ngOnInit(): void {
    this.token = takeHashToken();
    if (!this.token) this.state.set('invalid');
  }

  /** On the click only: some mail programs open links by themselves. */
  confirm(): void {
    this.state.set('confirming');
    this.error.set('');
    this.links.confirmAddress(this.token).subscribe({
      next: () => {
        this.state.set('done');
        // This browser may be signed in to another account than the one just confirmed.
        this.session.refresh().subscribe();
      },
      error: (err: unknown) => {
        const code = ApiError.from(err).code;
        if (code === 'AUTH_EMAIL_LINK_INVALID' || code === 'VALIDATION_ERROR') {
          this.state.set('invalid');
          return;
        }
        this.state.set('ready');
        this.error.set(this.texts.of(err));
      },
    });
  }
}
