import { Pipe, PipeTransform, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { LocalText } from '@core/models/community';

export function localText(text: LocalText, lang: string | null | undefined): string {
  return text[lang as keyof LocalText] ?? text.fr;
}

/** `{{ group.name | msLocal }}`: in the language of the page, which changes without the value changing. */
@Pipe({ name: 'msLocal', pure: false })
export class LocalTextPipe implements PipeTransform {
  private readonly translate = inject(TranslateService);

  transform(text: LocalText): string {
    return localText(text, this.translate.getCurrentLang());
  }
}
