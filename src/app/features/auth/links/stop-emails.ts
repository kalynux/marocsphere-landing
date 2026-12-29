import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { AccountLinksService } from '@core/auth/account-links.service';
import { AuthCard } from '@shared/components/auth-card/auth-card';
import { FormError } from '@shared/components/form-error/form-error';

/**
 * `/stop-emails?kind=…&token=…`, the link at the bottom of some mails, for every role: never rename
 * it. It calls nothing before the click, or a mail program that checks links would stop the mails.
 */
@Component({
  selector: 'app-stop-emails',
  imports: [RouterLink, TranslatePipe, AuthCard, FormError],
  template: `
    <app-auth-card heading="EMAIL_PREFERENCES.STOP_TITLE">
      @switch (state()) {
        @case ('stopped') {
          <p class="text-sm mb-3" role="status">{{ 'EMAIL_PREFERENCES.STOPPED' | translate }}</p>
          <p class="text-sm text-muted-foreground">{{ 'EMAIL_PREFERENCES.SWITCH_BACK' | translate }}</p>
        }
        @case ('invalid') {
          <p class="text-sm mb-6" role="alert">{{ 'EMAIL_PREFERENCES.ERROR.EMAIL_STOP_LINK_INVALID' | translate }}</p>
          <a routerLink="/account/profile" [queryParams]="{ tab: 'emails' }" class="block text-center px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold">
            {{ 'EMAIL_PREFERENCES.TO_PROFILE' | translate }}
          </a>
        }
        @default {
          <p class="text-sm mb-3">{{ (kind === 'REVIEWS' ? 'EMAIL_PREFERENCES.STOP_REVIEWS' : 'EMAIL_PREFERENCES.STOP_MESSAGES') | translate }}</p>
          <p class="text-sm text-muted-foreground mb-6">{{ 'EMAIL_PREFERENCES.ALWAYS_SENT' | translate }}</p>
          <button type="button" (click)="stop()" [disabled]="state() === 'stopping'"
            class="w-full px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold disabled:opacity-60">{{ 'EMAIL_PREFERENCES.STOP' | translate }}</button>
          <app-form-error class="block mt-4" [text]="error()" />
        }
      }
    </app-auth-card>
  `,
})
export class StopEmails implements OnInit {
  private readonly links = inject(AccountLinksService);
  private readonly texts = inject(ErrorTexts);
  private readonly query = inject(ActivatedRoute).snapshot.queryParamMap;

  protected readonly kind = this.query.get('kind') ?? '';
  private readonly token = this.query.get('token') ?? '';
  readonly state = signal<'ready' | 'stopping' | 'stopped' | 'invalid'>('ready');
  readonly error = signal('');

  ngOnInit(): void {
    if (!this.token || !['REVIEWS', 'MESSAGES'].includes(this.kind)) this.state.set('invalid');
    window.history.replaceState(window.history.state, '', window.location.pathname);
  }

  stop(): void {
    this.state.set('stopping');
    this.error.set('');
    this.links.stopEmails(this.kind, this.token).subscribe({
      next: () => this.state.set('stopped'),
      error: (err: unknown) => {
        if (ApiError.from(err).status === 400) {
          this.state.set('invalid');
          return;
        }
        this.state.set('ready');
        this.error.set(this.texts.of(err));
      },
    });
  }
}
