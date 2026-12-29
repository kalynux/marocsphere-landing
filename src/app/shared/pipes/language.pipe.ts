import { Pipe, PipeTransform, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { localeOf } from '@core/i18n/locale';

const NAMES = new Map<string, Intl.DisplayNames>();

/** The name of a language (`es`) in the language of the page ("Espagnol"); as given when unknown. */
export function languageName(tag: string, lang: string | null | undefined): string {
  const locale = localeOf(lang);
  let names = NAMES.get(locale);
  if (!names) NAMES.set(locale, (names = new Intl.DisplayNames([locale], { type: 'language' })));
  try {
    const name = names.of(tag) ?? tag;
    return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
  } catch {
    return tag;
  }
}

/** `{{ guide.languages | msLanguages }}`: "Français, Anglais". Not pure: it follows the language of the page. */
@Pipe({ name: 'msLanguages', pure: false })
export class LanguagesPipe implements PipeTransform {
  private readonly translate = inject(TranslateService);

  transform(tags: string[]): string {
    const lang = this.translate.getCurrentLang();
    return tags.map((t) => languageName(t, lang)).join(lang === 'ar' ? '، ' : ', ');
  }
}
