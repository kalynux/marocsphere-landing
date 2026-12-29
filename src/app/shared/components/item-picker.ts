import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, ElementRef, afterNextRender, inject, input, output, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Observable, Subject, debounceTime, map } from 'rxjs';
import { Page, Query } from '@core/api/api';
import { StopKind } from '@core/models/itinerary';
import { CatalogService } from '@core/services/catalog.service';
import { ClientService } from '@core/services/client.service';
import { fullName } from '../utils/display.utils';
import { pagedList } from '../utils/paged-list';
import { ListFoot } from './list-foot';

/** `NOTE`: a text of the client's own. `ITINERARY`: one of their trips, shared already. */
export type PickerKind = StopKind | 'ITINERARY';

/** What the client chose. `city` is where it is, to tell two names apart. */
export interface Choice {
  kind: PickerKind;
  /** `null` for a note. */
  id: string | null;
  title: string;
  city: string | null;
  /** Of a landmark only. */
  latitude: number | null;
  longitude: number | null;
}

/** The window that finds what is on the site: a place, an experience, a guide, an artisan. For a day of a trip and for a post. */
@Component({
  selector: 'app-item-picker',
  imports: [RouterLink, TranslatePipe, ListFoot],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
  <dialog #window (close)="closed.emit()" aria-labelledby="picker-title"
    class="m-auto w-[calc(100%-1.5rem)] max-w-lg h-[85dvh] rounded-3xl bg-card text-foreground p-0 shadow-2xl backdrop:bg-black/50 text-start">
    <div class="h-full flex flex-col">
      <div class="flex items-start justify-between gap-3 p-5 pb-3">
        <h2 id="picker-title" class="font-heading font-bold text-xl">{{ heading() }}</h2>
        <button type="button" (click)="window.close()" [attr.aria-label]="'COMMON.CLOSE' | translate" class="w-9 h-9 shrink-0 rounded-full bg-muted flex items-center justify-center"><iconify-icon icon="lucide:x"></iconify-icon></button>
      </div>
      <div class="px-5 flex flex-wrap gap-2" role="group" [attr.aria-label]="'ITINERARY.WHAT' | translate">
        @for (k of kinds(); track k) {
        <button type="button" (click)="choose(k)" [attr.aria-pressed]="kind() === k" class="px-3 py-1.5 rounded-full text-xs font-semibold border"
          [class]="kind() === k ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:border-primary'">{{ 'ITINERARY.KIND_' + k | translate }}</button>
        }
      </div>
      <p class="px-5 pt-2 text-xs text-muted-foreground" role="status">@if (room() <= 0) { {{ full() | translate }} } @else if (added()) { {{ 'ITINERARY.ADDED' | translate: { name: added() } }} }</p>
      @if (kind() === 'NOTE') {
      <form (submit)="$event.preventDefault(); addNote()" class="p-5 flex flex-col gap-3">
        <input type="text" maxlength="150" [value]="note()" (input)="note.set($any($event.target).value)" [attr.aria-label]="'ITINERARY.KIND_NOTE' | translate" [placeholder]="'ITINERARY.NOTE_EXAMPLE' | translate"
          class="w-full px-4 py-3 rounded-xl bg-background border border-border text-sm" />
        <button type="submit" [disabled]="!note().trim() || room() <= 0" class="self-start px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-50">{{ 'ITINERARY.ADD' | translate }}</button>
      </form>
      } @else {
      <div class="p-5 pb-2">
        @if (kind() === 'ITINERARY') { <p class="text-sm text-muted-foreground">{{ 'ITINERARY.TRIP_NOTICE' | translate }}</p> } @else {
        <input type="search" maxlength="80" [value]="search()" (input)="search.set($any($event.target).value); typed$.next()"
          [attr.aria-label]="searchKey() | translate" [placeholder]="searchKey() | translate" class="w-full px-4 py-3 rounded-xl bg-background border border-border text-sm" />
        }
      </div>
      <div class="flex-1 min-h-0 overflow-y-auto px-5 pb-5">
        @if (list.empty()) {
        <p class="py-6 text-center text-sm text-muted-foreground">
          @if (kind() === 'ITINERARY') { {{ 'ITINERARY.NONE_SHARED' | translate }} <a routerLink="/account/itineraries" target="_blank" class="underline font-semibold">{{ 'CLIENT.MY_ITINERARIES' | translate }}</a> }
          @else { {{ 'MARKETPLACE.NO_RESULTS' | translate }} }
        </p>
        }
        <ul class="divide-y divide-border">
          @for (c of list.items(); track c.id) {
          <li class="py-2.5 flex items-center gap-3">
            <span class="flex-1 min-w-0 text-sm"><span class="block font-semibold break-words">{{ c.title }}</span>
              @if (c.city) { <span class="block text-xs text-muted-foreground">{{ c.city }}</span> }</span>
            <button type="button" (click)="add(c)" [disabled]="room() <= 0" [attr.aria-label]="('ITINERARY.ADD' | translate) + ' : ' + c.title"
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
export class ItemPicker {
  /** A finished text. */
  readonly heading = input.required<string>();
  readonly kinds = input<PickerKind[]>(['LANDMARK', 'EXPERIENCE', 'GUIDE', 'ARTISAN']);
  /** Where the search starts. */
  readonly city = input('');
  /** How many can still be added, and the key of what to say at none. */
  readonly room = input.required<number>();
  readonly full = input.required<string>();
  readonly picked = output<Choice>();
  readonly closed = output<void>();

  private readonly catalog = inject(CatalogService);
  private readonly client = inject(ClientService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('window');

  protected readonly kind = signal<PickerKind>('LANDMARK');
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

  protected choose(kind: PickerKind): void {
    this.kind.set(kind);
    if (kind !== 'NOTE') this.list.reload();
  }

  protected add(choice: Choice): void {
    this.added.set(choice.title);
    this.picked.emit(choice);
  }

  protected addNote(): void {
    const title = this.note().trim();
    if (!title || this.room() <= 0) return;
    this.add(choice('NOTE', null, title, null));
    this.note.set('');
  }

  private fetch(page: number): Observable<Page<Choice>> {
    const text = this.search().trim() || undefined;
    const query: Query = { page, limit: 20 };
    switch (this.kind()) {
      case 'EXPERIENCE':
        return choices(this.catalog.experiences({ ...query, q: text }), (e) => choice('EXPERIENCE', e.id, e.title, e.city));
      case 'GUIDE':
        return choices(this.catalog.guides({ ...query, city: text }), (g) => choice('GUIDE', g.id, fullName(g.firstName, g.lastName), g.city));
      case 'ARTISAN':
        return choices(this.catalog.artisans({ ...query, city: text }), (a) => choice('ARTISAN', a.id, fullName(a.firstName, a.lastName), a.city));
      case 'ITINERARY':
        return this.client.itineraries({ page, limit: 100 }).pipe(
          map((trips) => ({ ...trips, items: trips.items.filter((t) => t.shareToken).map((t) => choice('ITINERARY', t.id, t.title, null)) })),
        );
      default:
        return choices(this.landmarks(query, text), (l) => ({ ...choice('LANDMARK', l.id, l.name, l.zone), latitude: l.latitude, longitude: l.longitude }));
    }
  }

  /** The day's city lists the places of that zone; another word is looked for in their texts. */
  private landmarks(query: Query, text?: string) {
    return this.catalog.landmarks(text && text === this.city().trim() ? { ...query, zone: text } : { ...query, q: text });
  }
}

function choice(kind: PickerKind, id: string | null, title: string, city: string | null): Choice {
  return { kind, id, title, city, latitude: null, longitude: null };
}

function choices<T>(page$: Observable<Page<T>>, read: (item: T) => Choice): Observable<Page<Choice>> {
  return page$.pipe(map((page) => ({ ...page, items: page.items.map(read) })));
}
