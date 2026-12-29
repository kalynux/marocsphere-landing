import { Injectable, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { waitText } from '../i18n/locale';
import { ApiError } from './api-error';

/** The text of `403 EMAIL_NOT_VERIFIED`: `app-form-error` shows "Send again" beside it. */
export const EMAIL_NOT_VERIFIED_KEY = 'EMAIL_VERIFICATION.ERROR.EMAIL_NOT_VERIFIED';

/**
 * What to tell the visitor of a failed call: a translation key, or the finished text when it holds
 * a value (the wait of a limit, the reference of a server error). Both go through the `translate`
 * pipe, which leaves a finished text as it is. Never the API's own message, which is English.
 */
@Injectable({ providedIn: 'root' })
export class ErrorTexts {
  private readonly translate = inject(TranslateService);

  /** `codes`: the texts of the codes this screen explains itself; they win over the common ones. */
  of(err: unknown, codes: Record<string, string> = {}): string {
    const e = ApiError.from(err);
    if (codes[e.code]) return codes[e.code];
    switch (e.code) {
      case 'RATE_LIMITED': return this.translate.instant('COMMON.ERROR_RATE_LIMITED', { wait: this.wait(e) }) as string;
      case 'EMAIL_NOT_VERIFIED': return EMAIL_NOT_VERIFIED_KEY;
      case 'NETWORK_ERROR': return 'COMMON.ERROR_NETWORK';
      case 'AUTH_FORBIDDEN': return 'COMMON.CLIENTS_ONLY';
      case 'CONFLICT': return 'COMMON.ERROR_CONFLICT';
      case 'SYSTEM_NOT_READY':
      case 'STORAGE_UNAVAILABLE': return 'COMMON.ERROR_NOT_READY';
    }
    if (e.status >= 500 && e.requestId) {
      return this.translate.instant('COMMON.ERROR_REFERENCE', { reference: e.requestId }) as string;
    }
    return 'COMMON.ERROR_GENERIC';
  }

  /** How long to wait, in words, for a `429 RATE_LIMITED`. */
  wait(e: ApiError): string {
    return waitText(e.retryAfterSeconds, this.translate.getCurrentLang());
  }
}
