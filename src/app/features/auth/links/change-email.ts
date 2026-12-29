import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { AccountLinksService } from '@core/auth/account-links.service';
import { Session } from '@core/auth/session';
import { AuthCard } from '@shared/components/auth-card/auth-card';
import { FormError } from '@shared/components/form-error/form-error';
import { SignInForm } from '@shared/components/sign-in-form/sign-in-form';
import { takeHashToken } from '@shared/utils/link-token';

/**
 * `/change-email#token=…`, the address written in the mails: never rename it. The link works only
 * signed in to the account that asked, so a signed-out person signs in here, without losing it.
 */
@Component({
  selector: 'app-change-email',
  imports: [RouterLink, TranslatePipe, AuthCard, FormError, SignInForm],
  template: `
    <app-auth-card heading="EMAIL_CHANGE.PAGE_TITLE">
      @if (session.status() === 'unknown') {
        <p class="text-sm text-muted-foreground" role="status">{{ 'COMMON.LOADING' | translate }}</p>
      } @else if (state() === 'invalid' || state() === 'taken') {
        <p class="text-sm mb-6" role="alert">
          {{ (state() === 'taken' ? 'EMAIL_CHANGE.ERROR.TAKEN_SINCE' : 'EMAIL_CHANGE.ERROR.AUTH_EMAIL_LINK_INVALID') | translate }}
        </p>
        <a routerLink="/account/profile" [queryParams]="{ tab: 'security' }" class="block text-center px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold">
          {{ 'EMAIL_CHANGE.TO_PROFILE' | translate }}
        </a>
      } @else if (state() === 'done') {
        <p class="text-sm mb-6" role="status">{{ 'EMAIL_CHANGE.DONE' | translate: { email: session.user()?.email } }}</p>
        <a routerLink="/account" class="block text-center px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold">{{ 'EMAIL_VERIFICATION.CONTINUE' | translate }}</a>
      } @else if (!session.user()) {
        <p class="text-sm mb-5">{{ 'EMAIL_CHANGE.SIGN_IN_OLD' | translate }}</p>
        <app-sign-in-form />
      } @else {
        <p class="text-sm mb-6">{{ 'EMAIL_CHANGE.READY' | translate: { email: session.user()?.email } }}</p>
        <button type="button" (click)="confirm()" [disabled]="state() === 'confirming'"
          class="w-full px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold disabled:opacity-60">
          {{ (state() === 'confirming' ? 'EMAIL_VERIFICATION.CONFIRMING' : 'EMAIL_CHANGE.CONFIRM') | translate }}
        </button>
        <app-form-error class="block mt-4" [text]="error()" />
      }
    </app-auth-card>
  `,
})
export class ChangeEmail implements OnInit {
  private readonly links = inject(AccountLinksService);
  private readonly texts = inject(ErrorTexts);
  protected readonly session = inject(Session);

  private token = '';
  /** The address before the click: a second click finds it changed already. */
  private before = '';
  readonly state = signal<'ready' | 'confirming' | 'done' | 'invalid' | 'taken'>('ready');
  readonly error = signal('');

  ngOnInit(): void {
    this.token = takeHashToken();
    if (!this.token) this.state.set('invalid');
    void this.session.ready();
  }

  confirm(): void {
    this.before = this.session.user()?.email ?? '';
    this.state.set('confirming');
    this.error.set('');
    this.links.confirmChange(this.token).subscribe({
      next: () => this.state.set('done'),
      error: (err: unknown) => {
        const e = ApiError.from(err);
        if (e.code === 'AUTH_EMAIL_LINK_INVALID' || e.code === 'VALIDATION_ERROR') {
          this.session.refresh().subscribe((user) => this.state.set(user && user.email !== this.before ? 'done' : 'invalid'));
          return;
        }
        if (e.code === 'AUTH_EMAIL_TAKEN') {
          this.state.set('taken');
          return;
        }
        // A 401 shows the sign-in form: the link still works afterwards.
        this.state.set('ready');
        this.error.set(e.isUnauthorized ? '' : this.texts.of(e));
      },
    });
  }
}
