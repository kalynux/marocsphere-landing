import { Pipe, PipeTransform } from '@angular/core';
import { formatDateTime } from '../utils/display.utils';

/** `{{ booking.startAt | msDateTime }}`: the date and time in Morocco. */
@Pipe({ name: 'msDateTime' })
export class DateTimePipe implements PipeTransform {
  transform(iso: string | null | undefined): string {
    return formatDateTime(iso);
  }
}
