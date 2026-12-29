import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ErrorTexts } from '@core/api/error-texts';
import { ItinerarySummary } from '@core/models/itinerary';
import { ClientService } from '@core/services/client.service';
import { ConfirmDialog } from '@shared/components/confirm-dialog';
import { FormError } from '@shared/components/form-error/form-error';
import { ListFoot } from '@shared/components/list-foot';
import { DatePipe } from '@shared/pipes/date-time.pipe';
import { pagedList } from '@shared/utils/paged-list';

/** My trips, the last changed first. With `?add=LANDMARK:<id>`, the client chooses the trip a place goes to. */
@Component({
  selector: 'app-itineraries-page',
  imports: [RouterLink, TranslatePipe, DatePipe, ConfirmDialog, FormError, ListFoot],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
<div class="min-h-full w-full bg-background text-foreground font-sans">
  <main class="max-w-4xl mx-auto w-full p-5 lg:p-8 flex flex-col gap-6">
    <header class="flex flex-col gap-1">
      <h1 class="text-2xl lg:text-3xl font-heading font-bold">{{ (add() ? 'ITINERARY.CHOOSE' : 'CLIENT.MY_ITINERARIES') | translate }}</h1>
      <p class="text-sm text-muted-foreground">{{ 'ITINERARY.SUBTITLE' | translate }}</p>
    </header>

    <form (submit)="$event.preventDefault(); create()" class="flex flex-col sm:flex-row gap-2">
      <input type="text" [value]="title()" (input)="title.set($any($event.target).value)" maxlength="120" required
        [attr.aria-label]="'ITINERARY.TITLE' | translate" [placeholder]="'ITINERARY.TITLE_EXAMPLE' | translate"
        class="flex-1 min-w-0 px-4 py-3 rounded-xl bg-card border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" />
      <button type="submit" [disabled]="creating() || !title().trim()" class="px-5 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-50 inline-flex items-center justify-center gap-2">
        <iconify-icon icon="lucide:plus"></iconify-icon> {{ 'ITINERARY.NEW' | translate }}
      </button>
    </form>
    <app-form-error [text]="error()" />

    @if (list.empty()) {
    <div class="p-10 rounded-3xl bg-card border border-border text-center flex flex-col items-center gap-3">
      <iconify-icon icon="lucide:map" class="text-4xl text-muted-foreground"></iconify-icon>
      <p class="font-semibold">{{ 'ITINERARY.NONE' | translate }}</p>
      <a routerLink="/landmarks" class="text-sm underline font-semibold">{{ 'ITINERARY.SEE_PLACES' | translate }}</a>
    </div>
    }

    <ul class="flex flex-col gap-3">
      @for (it of list.items(); track it.id) {
      <li class="bg-card border border-border rounded-2xl p-4 flex items-center gap-3 hover:border-primary transition-colors">
        <a [routerLink]="['/account/itineraries', it.id]" [queryParams]="{ add: add() || null }" class="flex-1 min-w-0 flex flex-col gap-1">
          <span class="font-semibold break-words">{{ it.title }}</span>
          <span class="text-xs text-muted-foreground">
            {{ 'CLIENT.DAYS' | translate: { count: it.dayCount } }} · {{ 'ITINERARY.STOPS' | translate: { count: it.stopCount } }}
            @if (it.startDate) { · {{ it.startDate | msDate }} }
          </span>
          @if (it.cities.length) { <span class="text-xs text-muted-foreground truncate">{{ it.cities.join(' · ') }}</span> }
          @if (it.generatedByAi || it.shareToken) {
          <span class="flex flex-wrap gap-2 text-[11px] font-semibold">
            @if (it.generatedByAi) { <span class="px-2 py-0.5 rounded-full bg-muted">{{ 'ITINERARY.BY_AI' | translate }}</span> }
            @if (it.shareToken) { <span class="px-2 py-0.5 rounded-full bg-muted">{{ 'ITINERARY.SHARED' | translate }}</span> }
          </span>
          }
        </a>
        @if (!add()) {
        <button type="button" (click)="deleting.set(it)" [attr.aria-label]="('ITINERARY.DELETE' | translate) + ' : ' + it.title" class="p-2.5 rounded-lg text-muted-foreground hover:text-red-700 hover:bg-muted">
          <iconify-icon icon="lucide:trash-2"></iconify-icon>
        </button>
        }
      </li>
      }
    </ul>
    <app-list-foot [list]="list" />
  </main>
  @if (deleting(); as it) {
  <app-confirm-dialog [question]="'ITINERARY.DELETE_QUESTION' | translate: { title: it.title }" yes="ITINERARY.DELETE" (answer)="answered(it, $event)" />
  }
</div>`,
})
export class ItinerariesPage {
  readonly add = input<string>();

  private readonly client = inject(ClientService);
  private readonly router = inject(Router);
  private readonly texts = inject(ErrorTexts);
  private readonly translate = inject(TranslateService);

  protected readonly list = pagedList<ItinerarySummary>((page) => this.client.itineraries({ page, limit: 20 }));
  protected readonly title = signal('');
  protected readonly creating = signal(false);
  protected readonly error = signal('');
  protected readonly deleting = signal<ItinerarySummary | null>(null);

  constructor() {
    this.list.reload();
  }

  protected create(): void {
    const title = this.title().trim();
    if (!title || this.creating()) return;
    this.creating.set(true);
    this.error.set('');
    this.client.createItinerary({ title, startDate: null, notes: null, days: [] }).subscribe({
      next: (trip) => void this.router.navigate(['/account/itineraries', trip.id], { queryParams: { add: this.add() || null } }),
      error: (err: unknown) => {
        this.creating.set(false);
        this.error.set(this.texts.of(err, { ITINERARY_LIMIT_REACHED: 'ITINERARY.LIMIT_REACHED' }));
      },
    });
  }

  protected answered(it: ItinerarySummary, yes: boolean): void {
    this.deleting.set(null);
    if (!yes) return;
    this.error.set('');
    this.client.deleteItinerary(it.id).subscribe({
      next: () => this.list.reload(false),
      error: (err: unknown) => {
        const text = this.texts.of(err, { NOT_FOUND: '' });
        // Deleted on another device: the list only has to say so too.
        if (text) this.error.set(this.translate.instant(text) as string);
        else this.list.reload(false);
      },
    });
  }
}
