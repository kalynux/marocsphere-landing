import { Pipe, PipeTransform, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { localeOf } from '@core/i18n/locale';
import { formatDate, formatDateTime, timeAgo } from '../utils/display.utils';

// Not pure: the text follows the language of the page, which changes without the value changing.

/** `{{ booking.startAt | msDateTime }}`: the date and time in Morocco. */
@Pipe({ name: 'msDateTime', pure: false })
export class DateTimePipe implements PipeTransform {
  private readonly translate = inject(TranslateService);

  transform(iso: string | null | undefined): string {
    return formatDateTime(iso, localeOf(this.translate.getCurrentLang()));
  }
}

/** `{{ review.createdAt | msDate }}`: the day in Morocco. */
@Pipe({ name: 'msDate', pure: false })
export class DatePipe implements PipeTransform {
  private readonly translate = inject(TranslateService);

  transform(iso: string | null | undefined): string {
    return formatDate(iso, localeOf(this.translate.getCurrentLang()));
  }
}

/** `{{ message.createdAt | msAgo }}`: "5 minutes ago", "yesterday", then the day. */
@Pipe({ name: 'msAgo', pure: false })
export class AgoPipe implements PipeTransform {
  private readonly translate = inject(TranslateService);

  transform(iso: string | null | undefined): string {
    return timeAgo(iso, localeOf(this.translate.getCurrentLang()));
  }
}
