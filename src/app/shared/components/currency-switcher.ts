import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { CurrencyService } from '@core/services/currency.service';

/** Which approximate price to show beside the dirhams. Nothing without rates. */
@Component({
  selector: 'app-currency-switcher',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'empty:hidden' },
  template: `@if (currency.choices().length > 1) {
    <select (change)="currency.choose($any($event.target).value)" [attr.aria-label]="'FX.CHOOSE' | translate" [title]="'FX.CHOOSE' | translate"
      class="px-2 py-1.5 rounded-lg border border-border bg-card text-xs font-semibold cursor-pointer">
      @for (c of currency.choices(); track c) { <option [value]="c" [selected]="c === currency.currency()">{{ c === 'MAD' ? 'MAD' : 'MAD + ' + c }}</option> }
    </select>
  }`,
})
export class CurrencySwitcher {
  protected readonly currency = inject(CurrencyService);
}
