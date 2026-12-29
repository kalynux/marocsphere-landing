import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { Api } from '../api/api';
import { Account, EmailChange, EmailPreferences } from '../models/account';
import { Session } from './session';

/**
 * What an account does with a link by mail, and the mails it receives: confirming the address,
 * a forgotten password, a new address, the kinds of mail switched off (`docs/client/`
 * `email-verification.md`, `password-reset.md`, `change-of-email.md`, `email-preferences.md`).
 */
@Injectable({ providedIn: 'root' })
export class AccountLinksService {
  private readonly api = inject(Api);
  private readonly session = inject(Session);

  // ── Confirming the address ────────────────────────────────────────────────

  confirmAddress(token: string): Observable<null> {
    return this.api.post('/auth/email-verification/confirm', { token });
  }

  /** `emailVerifiedAt` has a time when the address is confirmed already: no mail was sent. */
  sendConfirmation(): Observable<{ emailVerifiedAt: string | null }> {
    return this.api.post('/account/email-verification');
  }

  // ── Forgotten password ────────────────────────────────────────────────────

  /** The same answer with or without an account. */
  askPasswordReset(email: string): Observable<null> {
    return this.api.post('/auth/password-reset', { email });
  }

  /** Opens no session. */
  resetPassword(token: string, newPassword: string): Observable<null> {
    return this.api.post('/auth/password-reset/confirm', { token, newPassword });
  }

  // ── A new address ─────────────────────────────────────────────────────────

  /** The change that waits; its three fields are `null` when none does. */
  waitingChange(): Observable<EmailChange> {
    return this.api.get('/account/email/change');
  }

  askChange(newEmail: string, currentPassword: string): Observable<EmailChange> {
    return this.api.post('/account/email', { newEmail, currentPassword });
  }

  cancelChange(): Observable<null> {
    return this.api.delete('/account/email/change');
  }

  confirmChange(token: string): Observable<Account> {
    return this.api.post<Account>('/account/email/confirm', { token }).pipe(tap((account) => this.session.updated(account)));
  }

  // ── The mails that can be switched off ────────────────────────────────────

  emailPreferences(): Observable<EmailPreferences> {
    return this.api.get('/account/email-preferences');
  }

  /** Both values, always. */
  saveEmailPreferences(preferences: EmailPreferences): Observable<EmailPreferences> {
    return this.api.put('/account/email-preferences', preferences);
  }

  /** From the link of a mail, without signing in. */
  stopEmails(kind: string, token: string): Observable<{ kind: string }> {
    return this.api.post('/public/email-preferences/stop', { kind, token });
  }
}
