import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { CurrencyService } from '@core/services/currency.service';
import { PlatformService } from '@core/services/platform.service';

/** Under a page with converted prices: they are approximate, what is paid is in dirhams, and where the rates come from. */
@Component({
  selector: 'app-fx-note',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block empty:hidden' },
  template: `@if (currency.shown() > 0) {
    <p class="px-4 pb-6 text-center text-xs text-muted-foreground">
      {{ 'FX.NOTE' | translate }}
      @if (platform.ratesSimulated()) { {{ 'FX.EXAMPLES' | translate }} }
      @if (currency.attribution(); as source) { <a [href]="source.url" target="_blank" rel="noopener" class="underline">{{ source.text }}</a> }
    </p>
  }`,
})
export class FxNote {
  protected readonly currency = inject(CurrencyService);
  protected readonly platform = inject(PlatformService);
}
