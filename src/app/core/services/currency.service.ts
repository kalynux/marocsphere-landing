import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Api } from '../api/api';
import { Money } from '../models/catalog';

const KEY = 'ms_currency';
const OTHERS = ['EUR', 'USD'] as const;
export type Currency = 'MAD' | (typeof OTHERS)[number];

interface FxRates {
  /** How much of each currency one dirham buys. */
  rates: Partial<Record<string, number>>;
  /** The source asks for this link beside the converted prices. */
  attribution: { text: string; url: string } | null;
}

/**
 * The approximate price a visitor may see beside the dirhams, in euros or dollars. The rates are asked once per
 * visit, in the browser; without them (none less than 72 hours old, or no answer) every price stays in dirhams
 * only. What is paid is always in dirhams.
 */
@Injectable({ providedIn: 'root' })
export class CurrencyService {
  private readonly fx = signal<FxRates | null>(null);
  private readonly chosen = signal<Currency>('MAD');

  readonly choices = computed<Currency[]>(() => ['MAD', ...OTHERS.filter((c) => (this.fx()?.rates[c] ?? 0) > 0)]);
  readonly currency = computed<Currency>(() => (this.choices().includes(this.chosen()) ? this.chosen() : 'MAD'));
  readonly attribution = computed(() => this.fx()?.attribution ?? null);
  /** How many converted prices the page shows: the note about them is there only with them. */
  readonly shown = signal(0);

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const kept = OTHERS.find((c) => c === this.read());
    if (kept) this.chosen.set(kept);
    inject(Api)
      .get<FxRates | null>('/public/fx-rates')
      .subscribe({ next: (fx) => this.fx.set(fx), error: () => undefined });
  }

  choose(currency: Currency): void {
    this.chosen.set(currency);
    try {
      localStorage.setItem(KEY, currency);
    } catch {
      // Storage refused: the choice lasts for this visit.
    }
  }

  /** "32 €" for 35 000 centimes, rounded to the unit; empty when only dirhams are shown. */
  convert(centimes: Money | null | undefined, locale: string): string {
    const currency = this.currency();
    const rate = this.fx()?.rates[currency];
    if (currency === 'MAD' || !rate || !centimes) return '';
    const value = (centimes / 100) * rate;
    // Below ten, a rounded unit would be too far off.
    const digits = value < 10 ? 2 : 0;
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(value);
  }

  private read(): string | null {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  }
}
