import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, OnInit, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ErrorTexts } from '@core/api/error-texts';
import { Group } from '@core/models/community';
import { TravelGroupBody } from '@core/models/travel-group';
import { CommunityService } from '@core/services/community.service';
import { TravelGroupsService } from '@core/services/travel-groups.service';
import { FormError } from '@shared/components/form-error/form-error';
import { LanguagesPipe } from '@shared/pipes/language.pipe';
import { LocalTextPipe } from '@shared/pipes/local-text.pipe';
import { TRAVEL_ERRORS } from '@shared/utils/travel-errors';

const DAY = 86_400_000;
const MAX_DAYS = 30;
const LANGUAGES = ['fr', 'en', 'ar', 'es', 'de', 'it', 'pt', 'nl'];
const MAX_LANGUAGES = 5;

/** Opens a travel group, or changes it. */
@Component({
  selector: 'app-travel-editor',
  imports: [RouterLink, TranslatePipe, FormError, LanguagesPipe, LocalTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
  <div class="max-w-2xl mx-auto px-4 py-8 flex flex-col gap-6">
    <a [routerLink]="id() ? ['/community/travel', id()] : ['/community/travel']" class="text-xs text-muted-foreground hover:text-primary flex items-center gap-1 w-fit"><iconify-icon icon="lucide:arrow-left" class="rtl:rotate-180"></iconify-icon> {{ 'TRAVEL.TITLE' | translate }}</a>
    <header class="flex flex-col gap-1">
      <h1 class="text-2xl lg:text-3xl font-heading font-bold">{{ (id() ? 'TRAVEL.EDIT' : 'TRAVEL.NEW') | translate }}</h1>
      <p class="text-sm text-muted-foreground">{{ 'TRAVEL.NEW_HELP' | translate }}</p>
    </header>
    @if (loading()) { <p class="p-6 text-center text-muted-foreground" role="status">{{ 'COMMON.LOADING' | translate }}</p> }
    @else if (ready()) {
    <form class="bg-card border border-border rounded-3xl p-5 sm:p-6 flex flex-col gap-5 text-sm" (submit)="$event.preventDefault(); save()">
      <label class="flex flex-col gap-1 font-semibold">{{ 'TRAVEL.FIELD_TITLE' | translate }}
        <input type="text" required maxlength="80" dir="auto" [value]="title()" (input)="title.set($any($event.target).value)" [placeholder]="'TRAVEL.TITLE_EXAMPLE' | translate" class="px-4 py-3 rounded-xl bg-background border border-border font-normal" /></label>
      <label class="flex flex-col gap-1 font-semibold">{{ 'TRAVEL.CITY' | translate }}
        <input type="text" required maxlength="80" dir="auto" [value]="city()" (input)="city.set($any($event.target).value)" class="px-4 py-3 rounded-xl bg-background border border-border font-normal" /></label>
      <div class="grid gap-4 sm:grid-cols-3">
        <label class="flex flex-col gap-1 font-semibold min-w-0">{{ 'TRAVEL.FIRST_DAY' | translate }}
          <input type="date" required [min]="today" [value]="start()" (input)="start.set($any($event.target).value)" class="w-full min-w-0 px-3 py-3 rounded-xl bg-background border border-border font-normal" /></label>
        <label class="flex flex-col gap-1 font-semibold min-w-0">{{ 'TRAVEL.LAST_DAY' | translate }}
          <input type="date" required [min]="start() || today" [max]="lastPossible()" [value]="end()" (input)="end.set($any($event.target).value)" class="w-full min-w-0 px-3 py-3 rounded-xl bg-background border border-border font-normal" /></label>
        <label class="flex flex-col gap-1 font-semibold min-w-0">{{ 'TRAVEL.PLACES' | translate }}
          <input type="number" required min="2" max="12" [value]="places()" (input)="places.set(+$any($event.target).value)" class="w-full min-w-0 px-3 py-3 rounded-xl bg-background border border-border font-normal" /></label>
      </div>
      @if (start() && end() && !datesFit()) { <p class="text-destructive" role="alert">{{ 'TRAVEL.DATES_REFUSED' | translate }}</p> }
      <p class="-mt-3 text-xs text-muted-foreground">{{ 'TRAVEL.PLACES_HELP' | translate }}</p>
      <fieldset class="flex flex-col gap-2">
        <legend class="font-semibold mb-1">{{ 'TRAVEL.LANGUAGES' | translate }}</legend>
        <div class="flex flex-wrap gap-2">
          @for (l of all(); track l) {
          <button type="button" (click)="toggle(l)" [attr.aria-pressed]="languages().includes(l)" [disabled]="!languages().includes(l) && languages().length >= maxLanguages" class="px-3 py-1.5 rounded-full border text-xs font-semibold disabled:opacity-50"
            [class]="languages().includes(l) ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:border-primary'">{{ [l] | msLanguages }}</button>
          }
        </div>
      </fieldset>
      @if (interests().length) {
      <label class="flex flex-col gap-1 font-semibold">{{ 'TRAVEL.INTEREST' | translate }}
        <select [value]="interest()" (change)="interest.set($any($event.target).value)" class="px-4 py-3 rounded-xl bg-background border border-border font-normal">
          <option value="" [selected]="!interest()">{{ 'TRAVEL.NO_INTEREST' | translate }}</option>
          @for (g of interests(); track g.id) { <option [value]="g.id" [selected]="interest() === g.id">{{ g.name | msLocal }}</option> }
        </select></label>
      }
      <label class="flex flex-col gap-1 font-semibold">{{ 'TRAVEL.DESCRIPTION' | translate }}
        <textarea rows="5" maxlength="1000" dir="auto" [value]="description()" (input)="description.set($any($event.target).value)" [placeholder]="'TRAVEL.DESCRIPTION_EXAMPLE' | translate" class="px-4 py-3 rounded-xl bg-background border border-border font-normal resize-y"></textarea></label>
      <p class="text-xs text-muted-foreground">{{ 'TRAVEL.PUBLIC_NOTICE' | translate }}</p>
      <label class="flex items-start gap-3 cursor-pointer"><input type="checkbox" [checked]="adult()" (change)="adult.set($any($event.target).checked)" class="mt-0.5 w-4 h-4 shrink-0 accent-primary" /> {{ 'TRAVEL.ADULT' | translate }}</label>
      <app-form-error [text]="error()" />
      <button type="submit" [disabled]="!complete() || saving()" class="self-start px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold disabled:opacity-50">{{ (id() ? 'TRAVEL.SAVE' : 'TRAVEL.OPEN') | translate }}</button>
    </form>
    } @else { <app-form-error [text]="error()" /> }
  </div>`,
})
export class TravelEditor implements OnInit {
  readonly id = input<string>();

  private readonly groups = inject(TravelGroupsService);
  private readonly community = inject(CommunityService);
  private readonly router = inject(Router);
  private readonly texts = inject(ErrorTexts);

  protected readonly today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Casablanca' });
  protected readonly maxLanguages = MAX_LANGUAGES;
  protected readonly title = signal('');
  protected readonly city = signal('');
  protected readonly start = signal('');
  protected readonly end = signal('');
  protected readonly places = signal(4);
  protected readonly languages = signal<string[]>([]);
  protected readonly interest = signal('');
  protected readonly description = signal('');
  protected readonly adult = signal(false);
  protected readonly interests = signal<Group[]>([]);
  protected readonly loading = signal(false);
  protected readonly ready = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal('');

  /** Another language of a group written elsewhere stays in the list. */
  protected readonly all = computed(() => [...new Set([...LANGUAGES, ...this.languages()])]);
  protected readonly lastPossible = computed(() => (this.start() ? new Date(Date.parse(this.start()) + (MAX_DAYS - 1) * DAY).toISOString().slice(0, 10) : null));
  protected readonly datesFit = computed(() => this.end() >= this.start() && this.end() <= (this.lastPossible() ?? ''));
  protected readonly complete = computed(
    () => !!this.title().trim() && !!this.city().trim() && !!this.start() && !!this.end() && this.datesFit() && Number.isInteger(this.places()) && this.places() >= 2 && this.places() <= 12 && this.adult(),
  );

  ngOnInit(): void {
    // Without them the form still works.
    this.community.groups().subscribe({ next: (list) => this.interests.set(list), error: () => undefined });
    const id = this.id();
    if (!id) return this.ready.set(true);
    this.loading.set(true);
    this.groups.one(id).subscribe({
      next: (g) => {
        this.loading.set(false);
        if (!g.organisedByMe) return this.error.set('TRAVEL.ERROR_GONE');
        this.title.set(g.title);
        this.city.set(g.city);
        this.start.set(g.startDate);
        this.end.set(g.endDate);
        this.places.set(g.places);
        this.languages.set(g.languages);
        this.interest.set(g.interestGroupId ?? '');
        this.description.set(g.description ?? '');
        this.ready.set(true);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(this.texts.of(err, TRAVEL_ERRORS));
      },
    });
  }

  protected toggle(language: string): void {
    this.languages.update((list) => (list.includes(language) ? list.filter((l) => l !== language) : [...list, language]));
  }

  protected save(): void {
    if (!this.complete() || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    const body: TravelGroupBody = {
      title: this.title().trim(), description: this.description().trim() || null, city: this.city().trim(), startDate: this.start(), endDate: this.end(),
      places: this.places(), languages: this.languages(), interestGroupId: this.interest() || null, adult: true,
    };
    const id = this.id();
    (id ? this.groups.update(id, body) : this.groups.create(body)).subscribe({
      next: (g) => void this.router.navigate(['/community/travel', g.id], { replaceUrl: true }),
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(this.texts.of(err, TRAVEL_ERRORS));
      },
    });
  }
}
