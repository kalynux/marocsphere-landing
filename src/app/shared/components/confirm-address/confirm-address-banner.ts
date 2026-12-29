import { Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { AddressConfirmation } from '@core/auth/address-confirmation';
import { Session } from '@core/auth/session';
import { ResendConfirmation } from './resend-confirmation';

/** On every page while the address of the signed-in person waits for its confirmation. */
@Component({
  selector: 'app-confirm-address-banner',
  imports: [TranslatePipe, ResendConfirmation],
  host: { '(window:focus)': 'onFocus()' },
  template: `@if (waiting()) {
    <div class="px-4 py-2 border-b border-sky-200 bg-sky-50 text-sky-950 text-sm text-center" role="region" [attr.aria-label]="'EMAIL_VERIFICATION.TITLE' | translate">
      {{ 'EMAIL_VERIFICATION.BANNER' | translate: { email: user()?.email } }}
      <app-resend-confirmation />
    </div>
  }`,
})
export class ConfirmAddressBanner {
  private readonly confirmation = inject(AddressConfirmation);
  protected readonly waiting = this.confirmation.waiting;
  protected readonly user = inject(Session).user;

  protected onFocus(): void {
    if (this.waiting()) this.confirmation.recheck();
  }
}
