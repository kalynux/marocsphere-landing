import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Observable } from 'rxjs';
import { ErrorTexts } from '@core/api/error-texts';
import { StopKind } from '@core/models/itinerary';
import { TravelGroup, TravelProposal } from '@core/models/travel-group';
import { TravelGroupsService } from '@core/services/travel-groups.service';
import { FormError } from '@shared/components/form-error/form-error';
import { Choice, ItemPicker, PickerKind } from '@shared/components/item-picker';
import { TRAVEL_ERRORS } from '@shared/utils/travel-errors';

const PAGES: Partial<Record<StopKind, string>> = { LANDMARK: '/landmarks', EXPERIENCE: '/experiences', ARTISAN: '/artisans', GUIDE: '/guides' };
const ICONS: Record<StopKind, string> = { LANDMARK: 'lucide:landmark', EXPERIENCE: 'lucide:compass', ARTISAN: 'lucide:hammer', GUIDE: 'lucide:user-check', NOTE: 'lucide:pencil' };

/** The trip the group draws together: each proposes, all vote, the organiser keeps. */
@Component({
  selector: 'app-travel-plan',
  imports: [RouterLink, TranslatePipe, FormError, ItemPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
  <div class="flex flex-col gap-4">
    <p class="text-sm text-muted-foreground">{{ 'TRAVEL.PLAN_HELP' | translate }}</p>
    <app-form-error [text]="error()" />
    @for (d of days(); track d.day) {
    <section class="bg-card border border-border rounded-3xl p-4 sm:p-5 flex flex-col gap-3">
      <div class="flex items-center justify-between gap-3">
        <h3 class="font-heading font-bold">{{ d.day === null ? ('TRAVEL.WHOLE_TRIP' | translate) : ('TRAVEL.DAY' | translate: { n: d.day }) }}</h3>
        @if (open()) { <button type="button" (click)="picking.set({ day: d.day })" class="text-sm font-semibold inline-flex items-center gap-1.5 text-primary"><iconify-icon icon="lucide:plus"></iconify-icon> {{ 'TRAVEL.PROPOSE' | translate }}</button> }
      </div>
      @if (!d.proposals.length) { <p class="text-sm text-muted-foreground">{{ (d.day === null ? 'TRAVEL.WHOLE_TRIP_HELP' : 'TRAVEL.NO_PROPOSAL') | translate }}</p> }
      <ul class="flex flex-col gap-2">
        @for (p of d.proposals; track p.id) {
        <li class="rounded-2xl border p-3 flex flex-wrap items-center gap-3" [class]="p.kept ? 'border-primary bg-primary/5' : 'border-border'">
          <iconify-icon [attr.icon]="icons[p.kind]" class="text-lg text-primary shrink-0"></iconify-icon>
          <span class="flex-1 min-w-40 text-sm">
            @if (page(p); as path) { <a [routerLink]="path" class="font-semibold underline break-words" dir="auto">{{ p.title }}</a> }
            @else { <span class="font-semibold break-words" [class.text-muted-foreground]="!p.available" dir="auto">{{ p.title }}</span> }
            <span class="block text-xs text-muted-foreground">{{ 'ITINERARY.KIND_' + p.kind | translate }}@if (p.proposedBy) { · <bdi>{{ p.proposedBy }}</bdi> }@if (!p.available) { · {{ 'ITINERARY.STOP_GONE' | translate }} }@if (p.kept) { · <strong class="text-primary">{{ 'TRAVEL.KEPT' | translate }}</strong> }</span>
          </span>
          <button type="button" (click)="act(groups.vote(group().id, p.id, !p.voted))" [disabled]="busy() || !open()" [attr.aria-pressed]="p.voted" [attr.aria-label]="('TRAVEL.VOTE' | translate) + ' : ' + p.title"
            class="px-3 py-2 rounded-xl border text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-60" [class]="p.voted ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:border-primary'"><iconify-icon icon="lucide:thumbs-up"></iconify-icon> {{ p.votes }}</button>
          @if (open() && group().organisedByMe) {
          <button type="button" (click)="act(groups.keep(group().id, p.id, !p.kept))" [disabled]="busy()" class="px-3 py-2 rounded-xl border border-border text-sm font-semibold hover:bg-muted disabled:opacity-60">{{ (p.kept ? 'TRAVEL.UNKEEP' : 'TRAVEL.KEEP') | translate }}</button>
          }
          @if (open() && (p.mine || group().organisedByMe)) {
          <button type="button" (click)="act(groups.removeProposal(group().id, p.id))" [disabled]="busy()" [attr.aria-label]="('ITINERARY.REMOVE' | translate) + ' : ' + p.title" class="w-9 h-9 rounded-full hover:bg-muted flex items-center justify-center disabled:opacity-60"><iconify-icon icon="lucide:x"></iconify-icon></button>
          }
        </li>
        }
      </ul>
    </section>
    }
    @if (anyKept()) {
    <button type="button" (click)="copy()" [disabled]="busy()" class="self-start px-5 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60"><iconify-icon icon="lucide:map"></iconify-icon> {{ 'TRAVEL.COPY' | translate }}</button>
    }
  </div>
  @if (picking(); as p) {
  <app-item-picker [heading]="p.day === null ? ('TRAVEL.PROPOSE_TRIP' | translate) : ('TRAVEL.PROPOSE_DAY' | translate: { n: p.day })" [kinds]="kinds" [city]="group().city" [room]="100 - proposals().length" full="TRAVEL.ERROR_TOO_MANY_PROPOSALS" (picked)="propose($event, p.day)" (closed)="picking.set(null)" />
  }`,
})
export class TravelPlan {
  readonly group = input.required<TravelGroup>();
  readonly open = input(true);

  protected readonly groups = inject(TravelGroupsService);
  private readonly texts = inject(ErrorTexts);
  private readonly router = inject(Router);
  protected readonly kinds: PickerKind[] = ['LANDMARK', 'EXPERIENCE', 'GUIDE', 'ARTISAN', 'NOTE'];
  protected readonly icons = ICONS;
  protected readonly proposals = signal<TravelProposal[]>([]);
  protected readonly picking = signal<{ day: number | null } | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly anyKept = computed(() => this.proposals().some((p) => p.kept));
  protected readonly days = computed(() => {
    const { startDate, endDate } = this.group();
    const count = Math.round((Date.parse(endDate) - Date.parse(startDate)) / 86_400_000) + 1;
    // A shorter trip keeps the proposals of its former last days in sight.
    const last = Math.max(count, ...this.proposals().map((p) => p.day ?? 0));
    return [null, ...Array.from({ length: last }, (_, i) => i + 1)].map((day) => ({ day, proposals: this.proposals().filter((p) => p.day === day) }));
  });

  constructor() {
    const id = computed(() => this.group().id);
    effect(() => {
      id();
      untracked(() => this.read());
    });
  }

  protected page(p: TravelProposal): string[] | null {
    const base = PAGES[p.kind];
    return base && p.refId && p.available ? [base, p.refId] : null;
  }

  protected propose(choice: Choice, day: number | null): void {
    const kind = choice.kind as StopKind;
    this.act(this.groups.propose(this.group().id, { day, kind, refId: choice.id, title: kind === 'NOTE' ? choice.title : null }));
  }

  protected act(call: Observable<unknown>): void {
    this.busy.set(true);
    this.error.set('');
    call.subscribe({ next: () => this.read(), error: (err: unknown) => this.failed(err) });
  }

  protected copy(): void {
    this.busy.set(true);
    this.error.set('');
    this.groups.copy(this.group().id).subscribe({
      next: ({ itineraryId }) => void this.router.navigate(['/account/itineraries', itineraryId]),
      error: (err: unknown) => this.failed(err),
    });
  }

  private read(): void {
    this.groups.proposals(this.group().id).subscribe({
      next: (list) => {
        this.busy.set(false);
        this.proposals.set(list);
      },
      error: (err: unknown) => this.failed(err),
    });
  }

  private failed(err: unknown): void {
    this.busy.set(false);
    this.error.set(this.texts.of(err, { ...TRAVEL_ERRORS, ITINERARY_LIMIT_REACHED: 'ITINERARY.LIMIT_REACHED' }));
  }
}
