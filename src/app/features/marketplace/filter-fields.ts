import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { EXPERIENCE_CATEGORIES, FilterChoices, PRODUCT_CATEGORIES } from '@core/models/catalog';
import { localeOf } from '@core/i18n/locale';
import { languageName } from '@shared/pipes/language.pipe';
import { FIELDS, MarketplaceFilters } from './marketplace-query';

interface Option {
  value: string;
  label: string;
}

/** The filter fields of one list: beside the results on a computer, in a drawer on a phone. */
@Component({
  selector: 'app-filter-fields',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './filter-fields.html',
  host: { class: 'contents' },
})
export class FilterFields {
  readonly filters = input.required<MarketplaceFilters>();
  /** What the API says can be chosen; `null` while it loads or when it failed: those lists are hidden. */
  readonly choices = input<FilterChoices | null>(null);
  readonly changed = output<Partial<MarketplaceFilters>>();

  private readonly translate = inject(TranslateService);
  private readonly locale = computed(() => localeOf(this.translate.currentLang()));

  protected readonly categories = computed(() =>
    this.translated('CATEGORY', this.filters().tab === 'products'
      ? PRODUCT_CATEGORIES.map((value) => ({ value }))
      : (this.choices()?.categories ?? EXPERIENCE_CATEGORIES.map((value) => ({ value }))), this.filters().category));
  protected readonly crafts = computed(() => this.translated('CRAFT', this.choices()?.crafts ?? [], this.filters().craft));
  protected readonly cities = computed(() =>
    withChosen((this.choices()?.cities ?? []).map((c) => ({ value: c.value, label: `${c.value} (${c.count})` })), this.filters().city));
  protected readonly languages = computed(() => {
    const lang = this.translate.currentLang();
    return withChosen(
      this.sorted((this.choices()?.languages ?? []).map((c) => ({ value: c.value, label: `${languageName(c.value, lang)} (${c.count})` }))),
      this.filters().language,
      (tag) => languageName(tag, lang),
    );
  });
  protected readonly cooperatives = computed(() =>
    withChosen((this.choices()?.cooperatives ?? []).map((c) => ({ value: c.id, label: `${c.name} (${c.count})` })), this.filters().cooperative, () => '—'));

  protected has(field: (typeof FIELDS)['products'][number]): boolean {
    return FIELDS[this.filters().tab].includes(field);
  }

  protected price(field: 'min' | 'max', input: HTMLInputElement): void {
    const value = input.value.trim();
    // A number the browser refuses reads as '': put back what the address holds.
    if (input.validity.badInput) return void (input.value = String(this.filters()[field] ?? ''));
    this.changed.emit({ [field]: value === '' ? null : Math.min(9_999_999, Math.max(0, Math.round(Number(value)))) });
  }

  private translated(prefix: string, codes: readonly { value: string; count?: number }[], chosen: string | null): Option[] {
    this.translate.currentLang();
    const name = (code: string) => this.translate.instant(`${prefix}.${code}`) as string;
    return withChosen(
      this.sorted(codes.map((c) => ({ value: c.value, label: c.count === undefined ? name(c.value) : `${name(c.value)} (${c.count})` }))),
      chosen,
      name,
    );
  }

  private sorted(options: Option[]): Option[] {
    return options.sort((a, b) => a.label.localeCompare(b.label, this.locale()));
  }
}

/** An address may name a choice nobody has any more: it stays shown as chosen, without a result. */
function withChosen(options: Option[], chosen: string | null, label: (value: string) => string = (v) => v): Option[] {
  return !chosen || options.some((o) => o.value === chosen) ? options : [...options, { value: chosen, label: label(chosen) }];
}
