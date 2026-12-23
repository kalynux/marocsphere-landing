import { Pipe, PipeTransform } from '@angular/core';
import { formatMad } from '../utils/display.utils';

/** `{{ product.sale.price | mad }}`: centimes of MAD → "450 MAD". */
@Pipe({ name: 'mad' })
export class MadPipe implements PipeTransform {
  transform(centimes: number | null | undefined): string {
    return formatMad(centimes);
  }
}
