import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Api } from '../api/api';

interface Platform {
  environment: string;
  simulated: string[];
  disabled: string[];
}

/**
 * What this deployment runs (`GET /api/public/platform`), asked once, in the browser. When the
 * API does not answer, nothing is simulated and nothing is off: a function that is off says so
 * itself when it is used.
 */
@Injectable({ providedIn: 'root' })
export class PlatformService {
  private readonly platform = signal<Platform | null>(null);
  private readonly answered = signal(false);

  /** False until the API answered or failed: the client's home waits for it, or an assistant that is off would show for a moment. */
  readonly known = this.answered.asReadonly();
  readonly testSite = computed(() => isTestSite(this.platform()?.simulated ?? []));
  /** The answers of the assistant are examples: it must say so. */
  readonly assistantSimulated = computed(() => (this.platform()?.simulated ?? []).includes('ASSISTANT'));
  /** The exchange rates are made up. */
  readonly ratesSimulated = computed(() => (this.platform()?.simulated ?? []).includes('EXCHANGE_RATES'));
  readonly assistantOff = computed(() => (this.platform()?.disabled ?? []).includes('ASSISTANT'));
  readonly communityOff = computed(() => (this.platform()?.disabled ?? []).includes('COMMUNITY'));

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    inject(Api)
      .get<Platform>('/public/platform')
      .subscribe({
        next: (p) => {
          this.platform.set(p);
          this.answered.set(true);
        },
        error: () => this.answered.set(true),
      });
  }
}

/** Nothing is charged or shipped on this deployment: every page must say so. */
export function isTestSite(simulated: readonly string[]): boolean {
  return simulated.includes('PAYMENTS') || simulated.includes('SHIPPING');
}
