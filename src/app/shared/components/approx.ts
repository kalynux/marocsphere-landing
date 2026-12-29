import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { localeOf } from '@core/i18n/locale';
import { CurrencyService } from '@core/services/currency.service';

/** Beside a price in dirhams: "(≈ 32 €)" when the visitor chose another currency, else nothing. */
@Component({
  selector: 'app-approx',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'empty:hidden ms-1 text-xs font-normal text-muted-foreground whitespace-nowrap' },
  template: `@if (text()) {<bdi>(≈ {{ text() }})</bdi>}`,
})
export class Approx {
  /** In centimes of MAD. */
  readonly of = input.required<number | null | undefined>();
  private readonly currency = inject(CurrencyService);
  private readonly translate = inject(TranslateService);
  protected readonly text = computed(() => this.currency.convert(this.of(), localeOf(this.translate.currentLang() ?? 'fr')));

  constructor() {
    effect((onCleanup) => {
      if (!this.text()) return;
      this.currency.shown.update((n) => n + 1);
      onCleanup(() => this.currency.shown.update((n) => n - 1));
    });
  }
}
