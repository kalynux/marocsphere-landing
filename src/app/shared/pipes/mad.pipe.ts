import { Pipe, PipeTransform, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { localeOf } from '@core/i18n/locale';
import { formatMad } from '../utils/display.utils';

/** `{{ product.sale.price | mad }}`: centimes of MAD → "450 MAD", written as the language of the page writes numbers. */
@Pipe({ name: 'mad', pure: false })
export class MadPipe implements PipeTransform {
  private readonly translate = inject(TranslateService);

  transform(centimes: number | null | undefined): string {
    return formatMad(centimes, localeOf(this.translate.getCurrentLang()));
  }
}
