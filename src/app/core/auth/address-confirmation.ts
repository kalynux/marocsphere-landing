import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiError } from '../api/api-error';
import { ErrorTexts } from '../api/error-texts';
import { AccountLinksService } from './account-links.service';
import { Session } from './session';

/** The signed-in person's address: whether it waits for its confirmation, and "Send again". */
@Injectable({ providedIn: 'root' })
export class AddressConfirmation {
  private readonly links = inject(AccountLinksService);
  private readonly session = inject(Session);
  private readonly texts = inject(ErrorTexts);

  /** Only the roles that must confirm: staff accounts are born confirmed, a DMC cannot sign in. */
  readonly waiting = computed(() => {
    const user = this.session.user();
    return !!user && !user.emailVerifiedAt && ['CLIENT', 'ARTISAN', 'GUIDE'].includes(user.role);
  });
  readonly state = signal<'idle' | 'sending' | 'sent' | 'undeliverable' | 'failed'>('idle');
  /** The text of `failed`. */
  readonly error = signal('');

  send(): void {
    if (this.state() === 'sending') return;
    this.state.set('sending');
    this.links.sendConfirmation().subscribe({
      next: ({ emailVerifiedAt }) => {
        this.state.set(emailVerifiedAt ? 'idle' : 'sent');
        // Confirmed meanwhile, on another device: no mail was sent.
        if (emailVerifiedAt) this.recheck();
      },
      error: (err: unknown) => {
        if (ApiError.from(err).code === 'EMAIL_UNDELIVERABLE') {
          this.state.set('undeliverable');
          return;
        }
        this.error.set(this.texts.of(err, {}));
        this.state.set('failed');
      },
    });
  }

  /** The link is often opened in another tab or on a phone. */
  recheck(): void {
    this.session.refresh().subscribe((user) => {
      if (user?.emailVerifiedAt) this.state.set('idle');
    });
  }
}
