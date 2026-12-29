import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { AddressConfirmation } from '@core/auth/address-confirmation';
import { Session, dashboardUrl } from '@core/auth/session';

/** "Send again", and what came of it: for the banner, a refused action and a link that is too old. */
@Component({
  selector: 'app-resend-confirmation',
  imports: [RouterLink, TranslatePipe],
  template: `
    @switch (confirmation.state()) {
      @case ('sent') { <span role="status">{{ 'EMAIL_VERIFICATION.SENT' | translate }}</span> }
      @case ('undeliverable') {
        <span role="alert">{{ 'EMAIL_VERIFICATION.ERROR.EMAIL_UNDELIVERABLE' | translate }}
          @if (isClient()) {
            <a routerLink="/account/profile" [queryParams]="{ tab: 'security' }" class="underline font-semibold">{{ 'EMAIL_VERIFICATION.CHANGE_ADDRESS' | translate }}</a> ·
            <a routerLink="/account/support" class="underline font-semibold">{{ 'EMAIL_VERIFICATION.CONTACT_SUPPORT' | translate }}</a>
          } @else {
            <a [href]="dashboard()" class="underline font-semibold">{{ 'EMAIL_VERIFICATION.CHANGE_ADDRESS' | translate }}</a>
          }
        </span>
      }
      @default {
        @if (confirmation.state() === 'failed') { <span role="alert">{{ confirmation.error() | translate }}</span> }
        <button type="button" class="underline font-semibold disabled:opacity-60" [disabled]="confirmation.state() === 'sending'" (click)="confirmation.send()">
          {{ (confirmation.state() === 'sending' ? 'EMAIL_VERIFICATION.SENDING' : 'EMAIL_VERIFICATION.SEND_AGAIN') | translate }}
        </button>
      }
    }
  `,
})
export class ResendConfirmation {
  protected readonly confirmation = inject(AddressConfirmation);
  private readonly session = inject(Session);
  protected readonly isClient = this.session.isClient;
  protected readonly dashboard = computed(() => dashboardUrl(this.session.user()?.role ?? 'CLIENT'));
}
