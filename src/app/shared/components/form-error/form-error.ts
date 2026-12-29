import { Component, computed, inject, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { EMAIL_NOT_VERIFIED_KEY } from '@core/api/error-texts';
import { AddressConfirmation } from '@core/auth/address-confirmation';
import { ResendConfirmation } from '../confirm-address/resend-confirmation';

/** Why an action failed, from `ErrorTexts.of(err)`; with "Send again" when it waits for the confirmation of the address. */
@Component({
  selector: 'app-form-error',
  host: { class: 'block empty:hidden' },
  imports: [TranslatePipe, ResendConfirmation],
  template: `@if (text() && !confirmedSince()) {
    <div class="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm" role="alert">
      {{ text() | translate }}
      @if (notVerified()) { <app-resend-confirmation /> }
    </div>
  }`,
})
export class FormError {
  private readonly confirmation = inject(AddressConfirmation);

  /** A translation key or a finished text; empty shows nothing. */
  readonly text = input.required<string>();
  protected readonly notVerified = computed(() => this.text() === EMAIL_NOT_VERIFIED_KEY);
  /** The link was opened meanwhile: the refusal is over. */
  protected readonly confirmedSince = computed(() => this.notVerified() && !this.confirmation.waiting());
}
