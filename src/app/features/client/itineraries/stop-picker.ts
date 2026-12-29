import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, ElementRef, afterNextRender, inject, input, output, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';
import { Observable, Subject, debounceTime, map } from 'rxjs';
import { Page, Query } from '@core/api/api';
import { ItineraryStop, StopKind } from '@core/models/itinerary';
import { CatalogService } from '@core/services/catalog.service';
import { ListFoot } from '@shared/components/list-foot';
import { fullName } from '@shared/utils/display.utils';
import { pagedList } from '@shared/utils/paged-list';

/** A place the client may add. `city` is where it is, to tell two names apart. */
interface Choice {
  stop: ItineraryStop;
  city: string | null;
}

const KINDS: StopKind[] = ['LANDMARK', 'EXPERIENCE', 'GUIDE', 'ARTISAN', 'NOTE'];

/** The window that adds stops to a day: search a place, an experience, a guide, an artisan, or write a note. */
@Component({
  selector: 'app-stop-picker',
  imports: [TranslatePipe, ListFoot],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
  <dialog #window (close)="closed.emit()" aria-labelledby="picker-title"
    class="m-auto w-[calc(100%-1.5rem)] max-w-lg h-[85dvh] rounded-3xl bg-card text-foreground p-0 shadow-2xl backdrop:bg-black/50 text-start">
    <div class="h-full flex flex-col">
      <div class="flex items-start justify-between gap-3 p-5 pb-3">
        <h2 id="picker-title" class="font-heading font-bold text-xl">{{ 'ITINERARY.ADD_TO_DAY' | translate: { n: day() } }}</h2>
        <button type="button" (click)="window.close()" [attr.aria-label]="'COMMON.CLOSE' | translate" class="w-9 h-9 shrink-0 rounded-full bg-muted flex items-center justify-center"><iconify-icon icon="lucide:x"></iconify-icon></button>
      </div>
      <div class="px-5 flex flex-wrap gap-2" role="group" [attr.aria-label]="'ITINERARY.WHAT' | translate">
        @for (k of kinds; track k) {
        <button type="button" (click)="choose(k)" [attr.aria-pressed]="kind() === k" class="px-3 py-1.5 rounded-full text-xs font-semibold border"
          [class]="kind() === k ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:border-primary'">{{ 'ITINERARY.KIND_' + k | translate }}</button>
        }
      </div>
      <p class="px-5 pt-2 text-xs text-muted-foreground" role="status">@if (room() <= 0) { {{ 'ITINERARY.DAY_FULL' | translate }} } @else if (added()) { {{ 'ITINERARY.ADDED' | translate: { name: added() } }} }</p>
      @if (kind() === 'NOTE') {
      <form (submit)="$event.preventDefault(); addNote()" class="p-5 flex flex-col gap-3">
        <input type="text" maxlength="150" [value]="note()" (input)="note.set($any($event.target).value)" [attr.aria-label]="'ITINERARY.KIND_NOTE' | translate" [placeholder]="'ITINERARY.NOTE_EXAMPLE' | translate"
          class="w-full px-4 py-3 rounded-xl bg-background border border-border text-sm" />
        <button type="submit" [disabled]="!note().trim() || room() <= 0" class="self-start px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-50">{{ 'ITINERARY.ADD' | translate }}</button>
      </form>
      } @else {
      <div class="p-5 pb-2">
        <input type="search" maxlength="80" [value]="search()" (input)="search.set($any($event.target).value); typed$.next()"
          [attr.aria-label]="searchKey() | translate" [placeholder]="searchKey() | translate" class="w-full px-4 py-3 rounded-xl bg-background border border-border text-sm" />
      </div>
      <div class="flex-1 min-h-0 overflow-y-auto px-5 pb-5">
        @if (list.empty()) { <p class="py-6 text-center text-sm text-muted-foreground">{{ 'MARKETPLACE.NO_RESULTS' | translate }}</p> }
        <ul class="divide-y divide-border">
          @for (c of list.items(); track c.stop.refId) {
          <li class="py-2.5 flex items-center gap-3">
            <span class="flex-1 min-w-0 text-sm"><span class="block font-semibold break-words">{{ c.stop.title }}</span>
              @if (c.city) { <span class="block text-xs text-muted-foreground">{{ c.city }}</span> }</span>
            <button type="button" (click)="add(c)" [disabled]="room() <= 0" [attr.aria-label]="('ITINERARY.ADD' | translate) + ' : ' + c.stop.title"
              class="px-3 py-2 rounded-lg border border-primary text-primary text-xs font-semibold disabled:opacity-40">{{ 'ITINERARY.ADD' | translate }}</button>
          </li>
          }
        </ul>
        <app-list-foot [list]="list" />
      </div>
      }
    </div>
  </dialog>`,
})
export class StopPicker {
  /** The number of the day the stops go to. */
  readonly day = input.required<number>();
  /** The city of the day: where the search starts. */
  readonly city = input('');
  /** How many stops the day can still take. */
  readonly room = input.required<number>();
  readonly picked = output<{ stop: ItineraryStop; city: string | null }>();
  readonly closed = output<void>();

  private readonly catalog = inject(CatalogService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('window');

  protected readonly kinds = KINDS;
  protected readonly kind = signal<StopKind>('LANDMARK');
  protected readonly search = signal('');
  protected readonly note = signal('');
  protected readonly added = signal('');
  protected readonly typed$ = new Subject<void>();
  protected readonly list = pagedList<Choice>((page) => this.fetch(page));

  constructor() {
    this.typed$.pipe(debounceTime(350), takeUntilDestroyed()).subscribe(() => this.list.reload(false));
    afterNextRender(() => {
      this.search.set(this.city());
      this.list.reload();
      this.dialog().nativeElement.showModal();
    });
  }

  /** The guides and the artisans are listed by city, the others by any word. */
  protected searchKey(): string {
    return this.kind() === 'GUIDE' || this.kind() === 'ARTISAN' ? 'ITINERARY.SEARCH_CITY' : 'ITINERARY.SEARCH';
  }

  protected choose(kind: StopKind): void {
    this.kind.set(kind);
    if (kind !== 'NOTE') this.list.reload();
  }

  protected add(choice: Choice): void {
    this.added.set(choice.stop.title);
    this.picked.emit(choice);
  }

  protected addNote(): void {
    const title = this.note().trim();
    if (!title || this.room() <= 0) return;
    this.add({ stop: stopOf('NOTE', null, title), city: null });
    this.note.set('');
  }

  private fetch(page: number): Observable<Page<Choice>> {
    const text = this.search().trim() || undefined;
    const query: Query = { page, limit: 20 };
    switch (this.kind()) {
      case 'EXPERIENCE':
        return choices(this.catalog.experiences({ ...query, q: text }), (e) => ({ stop: stopOf('EXPERIENCE', e.id, e.title), city: e.city }));
      case 'GUIDE':
        return choices(this.catalog.guides({ ...query, city: text }), (g) => ({ stop: stopOf('GUIDE', g.id, fullName(g.firstName, g.lastName)), city: g.city }));
      case 'ARTISAN':
        return choices(this.catalog.artisans({ ...query, city: text }), (a) => ({ stop: stopOf('ARTISAN', a.id, fullName(a.firstName, a.lastName)), city: a.city }));
      default:
        return choices(this.landmarks(query, text), (l) => ({ stop: { ...stopOf('LANDMARK', l.id, l.name), latitude: l.latitude, longitude: l.longitude }, city: l.zone }));
    }
  }

  /** The day's city lists the places of that zone; another word is looked for in their texts. */
  private landmarks(query: Query, text?: string) {
    return this.catalog.landmarks(text && text === this.city().trim() ? { ...query, zone: text } : { ...query, q: text });
  }
}

export function stopOf(kind: StopKind, refId: string | null, title: string): ItineraryStop {
  return { kind, refId, title, time: null, note: null, available: true, latitude: null, longitude: null };
}

function choices<T>(page$: Observable<Page<T>>, read: (item: T) => Choice): Observable<Page<Choice>> {
  return page$.pipe(map((page) => ({ ...page, items: page.items.map(read) })));
}
