import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { Itinerary, ItineraryStop, StopKind } from '@core/models/itinerary';
import { CatalogService } from '@core/services/catalog.service';
import { ClientService } from '@core/services/client.service';
import { ConfirmDialog } from '@shared/components/confirm-dialog';
import { FormError } from '@shared/components/form-error/form-error';
import { PlacesMap } from '@shared/components/places-map';
import { ShareTrip } from '@shared/components/share-trip';
import { DatePipe } from '@shared/pipes/date-time.pipe';
import { RouteStop } from '@shared/utils/place-route';
import { Choice, ItemPicker, PickerKind } from '@shared/components/item-picker';
import {
  MAX_DAYS, MAX_STOPS, TripDraft, addStop, changeDay, changeStop, dayDate, dayFor, draftPins, moved, refusedStops, removeStop, sameTrip, stopOf, stopToDay, toBody, toDraft,
} from './trip-draft';

const PAGES: Partial<Record<StopKind, string>> = { LANDMARK: '/landmarks', ARTISAN: '/artisans', GUIDE: '/guides', EXPERIENCE: '/experiences' };

const STOP_KINDS: PickerKind[] = ['LANDMARK', 'EXPERIENCE', 'GUIDE', 'ARTISAN', 'NOTE'];

/** One of my trips: its days and stops, on a map, changed here and saved whole. */
@Component({
  selector: 'app-itinerary-page',
  imports: [RouterLink, TranslatePipe, DatePipe, ConfirmDialog, FormError, PlacesMap, ShareTrip, ItemPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './itinerary-page.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { '(window:beforeunload)': 'beforeUnload($event)' },
})
export class ItineraryPage {
  protected readonly stopKinds = STOP_KINDS;
  readonly id = input.required<string>();
  /** `LANDMARK:<id>`: a place chosen on its page, to put in this trip. */
  readonly add = input<string>();

  private readonly client = inject(ClientService);
  private readonly catalog = inject(CatalogService);
  private readonly router = inject(Router);
  private readonly texts = inject(ErrorTexts);
  private readonly translate = inject(TranslateService);

  protected readonly trip = signal<Itinerary | null>(null);
  protected readonly draft = signal<TripDraft | null>(null);
  protected readonly missing = signal(false);
  protected readonly loadError = signal('');
  protected readonly error = signal('');
  protected readonly conflict = signal(false);
  protected readonly status = signal('');
  protected readonly saving = signal(false);
  /** "day.stop" of the stops the API refused, until the next change. */
  protected readonly refused = signal<string[]>([]);
  /** The day the window adds stops to. */
  protected readonly picking = signal<number | null>(null);
  protected readonly sharing = signal(false);
  protected readonly asking = signal<'leave' | 'delete' | 'reload' | null>(null);
  private leave: ((yes: boolean) => void) | null = null;

  protected readonly maxDays = MAX_DAYS;
  protected readonly maxStops = MAX_STOPS;
  protected readonly dayDate = dayDate;
  protected readonly changed = computed(() => {
    const trip = this.trip();
    const draft = this.draft();
    return !!trip && !!draft && !sameTrip(toDraft(trip), draft);
  });
  protected readonly pins = computed(() => (this.draft() ? draftPins(this.draft()!) : []), { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) });
  /** The number and colour of each stop's pin, by "day.stop". */
  protected readonly pinOf = computed<Record<string, RouteStop | undefined>>(() => {
    let next = 0;
    const pins = this.pins();
    return Object.fromEntries((this.draft()?.days ?? []).flatMap((d, i) => d.stops.flatMap((s, j) => (s.latitude === null || s.longitude === null ? [] : [[`${i}.${j}`, pins[next++]]]))));
  });

  constructor() {
    effect(() => {
      this.id();
      untracked(() => this.load());
    });
  }

  protected load(): void {
    this.loadError.set('');
    this.error.set('');
    this.conflict.set(false);
    this.missing.set(false);
    this.draft.set(null);
    this.client.itinerary(this.id()).subscribe({
      next: (trip) => {
        this.show(trip);
        this.addAsked();
      },
      error: (err: unknown) => {
        this.missing.set(ApiError.from(err).status === 404);
        this.loadError.set(this.texts.of(err, { NOT_FOUND: 'ITINERARY.GONE' }));
      },
    });
  }

  protected pageOf(stop: ItineraryStop): string[] | null {
    const page = PAGES[stop.kind];
    return stop.available && page && stop.refId ? [page, stop.refId] : null;
  }

  protected set(change: Partial<TripDraft>): void {
    this.update((d) => ({ ...d, ...change }));
  }

  protected setDay(day: number, change: { city?: string; note?: string }): void {
    this.update((d) => changeDay(d, day, change));
  }

  protected addDay(): void {
    this.update((d) => ({ ...d, days: [...d.days, { city: d.days.at(-1)?.city ?? '', note: '', stops: [] }] }));
  }

  protected moveDay(day: number, step: -1 | 1): void {
    this.update((d) => ({ ...d, days: moved(d.days, day, step) }));
  }

  protected removeDay(day: number): void {
    this.update((d) => ({ ...d, days: d.days.filter((_, i) => i !== day) }));
  }

  protected setStop(day: number, stop: number, change: Partial<ItineraryStop>): void {
    this.update((d) => changeStop(d, day, stop, change));
  }

  protected moveStop(day: number, stop: number, step: -1 | 1): void {
    this.update((d) => changeDay(d, day, { stops: moved(d.days[day].stops, stop, step) }));
  }

  protected toDay(day: number, stop: number, to: number): void {
    this.update((d) => stopToDay(d, day, stop, to));
  }

  protected removeStop(day: number, stop: number): void {
    this.update((d) => removeStop(d, day, stop));
  }

  protected picked(choice: Choice): void {
    const day = this.picking();
    if (day === null) return;
    this.update((d) => {
      const stop = { ...stopOf(choice.kind as StopKind, choice.id, choice.title), latitude: choice.latitude, longitude: choice.longitude };
      const next = addStop(d, day, stop);
      // A day without a city takes the one of its first place.
      return next.days[day].city || !choice.city ? next : changeDay(next, day, { city: choice.city });
    });
  }

  protected save(): void {
    const draft = this.draft();
    if (!draft || this.saving()) return;
    if (!draft.title.trim()) {
      this.error.set('ITINERARY.TITLE_NEEDED');
      return;
    }
    this.saving.set(true);
    this.error.set('');
    this.status.set('');
    this.client.saveItinerary(this.id(), toBody(draft)).subscribe({
      next: (trip) => {
        this.saving.set(false);
        this.show(trip);
        this.status.set('ITINERARY.SAVED');
      },
      error: (err: unknown) => {
        this.saving.set(false);
        const e = ApiError.from(err);
        this.refused.set(refusedStops(e.fields));
        this.conflict.set(e.code === 'CONFLICT');
        this.error.set(
          this.texts.of(err, {
            CONFLICT: 'ITINERARY.CONFLICT',
            NOT_FOUND: 'ITINERARY.GONE',
            VALIDATION_ERROR: this.refused().length ? 'ITINERARY.STOP_REFUSED' : 'ITINERARY.REFUSED',
          }),
        );
      },
    });
  }

  protected shared(shareToken: string | null): void {
    this.trip.update((t) => (t ? { ...t, shareToken } : t));
  }

  protected question(): string {
    const key = this.asking() === 'delete' ? 'ITINERARY.DELETE_QUESTION' : 'ITINERARY.LEAVE_QUESTION';
    return this.translate.instant(key, { title: this.trip()?.title ?? '' }) as string;
  }

  protected answered(yes: boolean): void {
    const asked = this.asking();
    this.asking.set(null);
    if (asked === 'leave') this.leave?.(yes);
    else if (yes && asked === 'reload') this.load();
    else if (yes) this.delete();
  }

  /** For the route: with unsaved changes, the client says whether to lose them. */
  mayLeave(): boolean | Promise<boolean> {
    if (!this.changed()) return true;
    this.leave?.(false);
    this.asking.set('leave');
    return new Promise((resolve) => (this.leave = resolve));
  }

  protected beforeUnload(event: BeforeUnloadEvent): void {
    if (this.changed()) event.preventDefault();
  }

  private delete(): void {
    this.client.deleteItinerary(this.id()).subscribe({
      next: () => this.gone(),
      error: (err: unknown) => (ApiError.from(err).status === 404 ? this.gone() : this.error.set(this.texts.of(err))),
    });
  }

  private gone(): void {
    this.draft.set(null);
    void this.router.navigate(['/account/itineraries']);
  }

  private update(change: (draft: TripDraft) => TripDraft): void {
    this.draft.update((d) => (d ? change(d) : d));
    this.refused.set([]);
    this.status.set('');
  }

  private show(trip: Itinerary): void {
    this.trip.set(trip);
    this.draft.set(toDraft(trip));
    this.refused.set([]);
  }

  private addAsked(): void {
    const id = /^LANDMARK:([0-9a-f]{24})$/.exec(this.add() ?? '')?.[1];
    if (!id) return;
    // Once only: a reload of the page must not add it again.
    void this.router.navigate([], { queryParams: {}, replaceUrl: true });
    this.catalog.landmark(id).subscribe({
      next: (l) => {
        const draft = this.draft();
        const day = draft && dayFor(draft, l.zone);
        if (day === null) return this.error.set('ITINERARY.FULL');
        this.update((d) => addStop(d, day, { ...stopOf('LANDMARK', l.id, l.name), latitude: l.latitude, longitude: l.longitude }, l.zone));
        this.status.set(this.translate.instant('ITINERARY.PLACE_ADDED', { name: l.name, n: day + 1 }) as string);
      },
      error: (err: unknown) => this.error.set(this.texts.of(err, { NOT_FOUND: 'LANDMARKS.NOT_FOUND' })),
    });
  }
}

