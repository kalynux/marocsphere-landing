import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Observable, catchError, of } from 'rxjs';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { ClientGate } from '@core/auth/client-gate';
import { Session } from '@core/auth/session';
import { Departure } from '@core/models/departure';
import { injectNotFound } from '@core/seo/not-found';
import { SeoService } from '@core/seo/seo.service';
import { DeparturesService } from '@core/services/departures.service';
import { PartnerSpaceService } from '@core/services/partner-space.service';
import { Approx } from '@shared/components/approx';
import { ConfirmDialog } from '@shared/components/confirm-dialog';
import { DepartureState } from '@shared/components/departures/departure-state';
import { FormError } from '@shared/components/form-error/form-error';
import { DatePipe } from '@shared/pipes/date-time.pipe';
import { LanguagesPipe } from '@shared/pipes/language.pipe';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { valueOf } from '@shared/utils/resource';
import { AfterDeparture } from './after-departure';

const ERRORS: Record<string, string> = {
  NOT_FOUND: 'DEPARTURES.ERROR_GONE',
  DEPARTURE_FULL: 'DEPARTURES.ERROR_FULL',
  DEPARTURE_CLOSED: 'DEPARTURES.ERROR_CLOSED',
  DEPARTURE_JOIN_REFUSED: 'DEPARTURES.ERROR_REFUSED',
  DEPARTURE_JOIN_LIMIT_REACHED: 'DEPARTURES.ERROR_TOO_MANY',
};
/** At once, for one traveller. */
const MAX_SEATS = 8;

/** A departure (server-rendered): the programme, the price paid on the spot, how many are still needed, and joining it. */
@Component({
  selector: 'app-departure-page',
  imports: [RouterLink, TranslatePipe, AfterDeparture, Approx, ConfirmDialog, DatePipe, DepartureState, FormError, LanguagesPipe, MadPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
  <div class="min-h-full w-full bg-background text-foreground font-sans">
    <div class="max-w-6xl mx-auto px-4 lg:px-8 py-8 flex flex-col gap-6">
      <a routerLink="/departures" [queryParams]="{ scope: joined() || waiting() ? 'MINE' : null }" class="text-xs text-muted-foreground hover:text-primary flex items-center gap-1 w-fit"><iconify-icon icon="lucide:arrow-left" class="rtl:rotate-180"></iconify-icon> {{ 'DEPARTURES.TITLE' | translate }}</a>
      @if (missing()) {
      <div class="py-12 flex flex-col items-center gap-3 text-center">
        <iconify-icon icon="lucide:calendar" class="text-4xl text-muted-foreground"></iconify-icon>
        <h1 class="text-lg font-semibold">{{ 'DEPARTURES.ERROR_GONE' | translate }}</h1>
        <a routerLink="/departures" class="underline text-sm font-semibold">{{ 'DEPARTURES.SEE_ALL' | translate }}</a>
      </div>
      } @else if (departure(); as d) {
      @if (d.status === 'CANCELLED') {
      <p class="p-4 rounded-2xl bg-muted text-sm" role="status"><strong>{{ 'DEPARTURES.CANCELLED' | translate }}.</strong> {{ 'DEPARTURES.CAUSE_' + d.cancelCause | translate }} @if (d.cancelReason) { <span dir="auto" class="block mt-1 whitespace-pre-line">{{ d.cancelReason }}</span> }</p>
      }
      @if (d.paused) { <p class="p-4 rounded-2xl bg-muted text-sm" role="status">{{ 'NETWORK.PAUSED' | translate }}</p> }
      @if (proposer(); as p) { <p class="p-4 rounded-2xl bg-card border border-border text-sm">{{ 'NETWORK.PROPOSED_BY' | translate: { name: p } }}</p> }
      <div class="grid gap-6 lg:grid-cols-3 items-start">
        <div class="lg:col-span-2 flex flex-col gap-6 min-w-0">
          <header class="bg-card border border-border rounded-3xl p-5 sm:p-6 flex flex-col gap-4 shadow-sm">
            <h1 dir="auto" class="text-2xl sm:text-3xl font-heading font-bold break-words">{{ d.title }}</h1>
            <ul class="flex flex-wrap gap-x-5 gap-y-2 text-sm">
              <li class="inline-flex items-center gap-1.5"><iconify-icon icon="lucide:map-pin" class="text-primary"></iconify-icon><bdi>{{ d.city }}</bdi></li>
              <li class="inline-flex items-center gap-1.5"><iconify-icon icon="lucide:calendar" class="text-primary"></iconify-icon>{{ d.startDate | msDate }}@if (d.endDate !== d.startDate) { – {{ d.endDate | msDate }} }</li>
              <li class="inline-flex items-center gap-1.5"><iconify-icon icon="lucide:clock" class="text-primary"></iconify-icon><bdi>{{ d.startTime }}</bdi></li>
              <li class="inline-flex items-center gap-1.5"><iconify-icon icon="lucide:languages" class="text-primary"></iconify-icon>{{ d.languages | msLanguages }}</li>
            </ul>
            <p dir="auto" class="text-sm whitespace-pre-line break-words">{{ d.description }}</p>
          </header>
          <section class="bg-card border border-border rounded-3xl p-5 sm:p-6 flex flex-col gap-4">
            <h2 class="font-heading font-bold text-xl">{{ 'DEPARTURES.PROGRAMME' | translate }}</h2>
            <ol class="flex flex-col gap-4 text-sm">
              @for (s of d.programme; track $index) {
              <li class="flex gap-3"><span class="shrink-0 w-16 font-semibold text-primary">{{ 'TRAVEL.DAY' | translate: { n: s.day } }}</span><span class="min-w-0"><span dir="auto" class="block font-semibold break-words">{{ s.title }}</span>@if (s.details) { <span dir="auto" class="block text-muted-foreground whitespace-pre-line break-words">{{ s.details }}</span> }</span></li>
              }
            </ol>
          </section>
          <section class="bg-card border border-border rounded-3xl p-5 sm:p-6 flex flex-col gap-3 text-sm">
            <h2 class="font-heading font-bold text-xl">{{ 'DEPARTURES.INCLUDED' | translate }}</h2>
            <ul class="flex flex-col gap-2">@for (i of d.included; track $index) { <li class="flex items-start gap-2"><iconify-icon icon="lucide:check" class="text-primary mt-0.5 shrink-0"></iconify-icon><span dir="auto" class="break-words min-w-0">{{ i }}</span></li> }</ul>
            <p class="text-muted-foreground">{{ 'DEPARTURES.NOT_INCLUDED' | translate }}</p>
            <h2 class="font-heading font-bold text-xl mt-2">{{ 'DEPARTURES.MEETING_POINT' | translate }}</h2>
            <p dir="auto" class="break-words">{{ d.meetingPoint }}</p>
          </section>
        </div>
        <aside class="flex flex-col gap-4 lg:sticky lg:top-24">
          <section class="bg-card border border-border rounded-3xl p-5 flex flex-col gap-4 shadow-sm">
            <p class="text-2xl font-bold">{{ d.pricePerPerson | mad }} <span class="text-sm font-normal text-muted-foreground">{{ 'MARKETPLACE.PER_PERSON' | translate }}</span> <app-approx [of]="d.pricePerPerson" /></p>
            @if (d.seller; as s) {
            <p class="text-sm">{{ 'NETWORK.SOLD_BY' | translate }} <bdi class="font-semibold">{{ s.name }}</bdi>. {{ 'NETWORK.PAY_AGENCY' | translate }}
              <span class="block text-xs text-muted-foreground">{{ 'NETWORK.LICENCE' | translate }} <bdi>{{ s.licenceNumber }}</bdi>, {{ 'NETWORK.SEEN_ON' | translate: { date: (s.licenceVerifiedOn | msDate) } }}</span></p>
            } @else { <p class="text-xs text-muted-foreground">{{ 'DEPARTURES.PAID_THERE' | translate }}</p> }
            @if (d.status !== 'CANCELLED') { <app-departure-state [departure]="d" /> }
            @if (d.mine) { <app-after-departure [departure]="d" (changed)="read.reload()" /> }
            <app-form-error [text]="error()" />
            @if (joined()) {
            <p class="p-3 rounded-xl bg-muted text-sm" role="status">{{ (d.status === 'CONFIRMED' ? 'DEPARTURES.YOU_LEAVE' : 'DEPARTURES.YOU_ARE_IN') | translate: { count: d.mine!.people } }}</p>
            @if (d.mine!.askedToConfirm) {
            <div class="p-3 rounded-xl border border-primary flex flex-col gap-3 text-sm">
              <p><strong class="block">{{ 'DEPARTURES.STILL_COMING' | translate }}</strong> {{ 'DEPARTURES.STILL_COMING_TEXT' | translate }}</p>
              <button type="button" (click)="act(departures.stillComing(d.id))" [disabled]="busy()" class="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold disabled:opacity-50">{{ 'DEPARTURES.I_COME' | translate }}</button>
            </div>
            }
            @if (!started()) { <button type="button" (click)="asked.set(true)" [disabled]="busy()" class="px-4 py-2.5 rounded-xl border border-border text-sm font-semibold hover:bg-muted">{{ 'DEPARTURES.LEAVE' | translate }}</button> }
            } @else if (waiting()) {
            <p class="p-3 rounded-xl bg-muted text-sm" role="status">{{ 'DEPARTURES.YOU_WAIT' | translate: { count: d.mine!.people } }}</p>
            <button type="button" (click)="act(departures.leave(d.id))" [disabled]="busy()" class="px-4 py-2.5 rounded-xl border border-border text-sm font-semibold hover:bg-muted">{{ 'DEPARTURES.STOP_WAITING' | translate }}</button>
            } @else if (d.mine?.status === 'REMOVED') { <p class="text-sm text-muted-foreground">{{ 'DEPARTURES.ERROR_REFUSED' | translate }}</p> }
            @else if (d.waitable) {
            <form class="flex flex-col gap-3 text-sm" (submit)="$event.preventDefault(); join()">
              <label class="flex flex-col gap-1 font-semibold">{{ 'DEPARTURES.HOW_MANY' | translate }}
                <select (change)="people.set(+$any($event.target).value)" class="px-3 py-2.5 rounded-xl bg-background border border-border font-normal">@for (n of choices(); track n) { <option [value]="n" [selected]="n === people()">{{ n }}</option> }</select></label>
              @if (mustWait()) { <p class="p-3 rounded-xl bg-muted" role="status">{{ 'DEPARTURES.WAIT_TEXT' | translate }}</p> }
              <label class="flex flex-col gap-1 font-semibold">{{ 'DEPARTURES.NOTE' | translate }}
                <textarea rows="3" maxlength="500" dir="auto" [value]="note()" (input)="note.set($any($event.target).value)" [placeholder]="'DEPARTURES.NOTE_EXAMPLE' | translate" class="px-3 py-2.5 rounded-xl bg-background border border-border font-normal resize-y"></textarea></label>
              <label class="flex items-start gap-3 cursor-pointer"><input type="checkbox" [checked]="adult()" (change)="adult.set($any($event.target).checked)" class="mt-0.5 w-4 h-4 shrink-0 accent-primary" /> {{ 'TRAVEL.ADULT' | translate }}</label>
              @if (proposer(); as p) { <label class="flex items-start gap-3 cursor-pointer"><input type="checkbox" [checked]="shareName()" (change)="shareName.set($any($event.target).checked)" class="mt-0.5 w-4 h-4 shrink-0 accent-primary" /> {{ 'NETWORK.SHARE_NAME' | translate: { name: p } }}</label> }
              <button type="submit" [disabled]="!adult() || busy()" class="px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold disabled:opacity-50">{{ (mustWait() ? 'DEPARTURES.WAIT' : 'DEPARTURES.JOIN') | translate }}</button>
              <p class="text-xs text-muted-foreground">{{ 'DEPARTURES.JOIN_HELP' | translate }}</p>
            </form>
            } @else if (d.status !== 'CANCELLED') { <p class="text-sm text-muted-foreground">{{ 'DEPARTURES.ERROR_CLOSED' | translate }}</p> }
          </section>
          <section class="bg-card border border-border rounded-3xl p-5 flex flex-col gap-2 text-sm">
            <h2 class="font-heading font-bold">{{ 'DEPARTURES.WITH_' + d.host.type | translate }}</h2>
            <p>@if (d.host.onSite) { <a [routerLink]="[d.host.type === 'GUIDE' ? '/guides' : '/cooperatives', d.host.id]" class="font-semibold underline"><bdi>{{ d.host.name }}</bdi></a> } @else { <bdi class="font-semibold">{{ d.host.name }}</bdi> }</p>
            @if (d.artisan; as a) { <p class="text-muted-foreground">{{ 'DEPARTURES.RECEIVED_BY' | translate }} <a [routerLink]="['/artisans', a.id]" class="underline"><bdi>{{ a.name }}</bdi></a></p> }
          </section>
        </aside>
      </div>
      } @else if (failure()) {
      <app-form-error [text]="failure()" />
      <button type="button" (click)="read.reload()" class="self-start px-4 py-2 rounded-xl bg-card border border-border text-sm font-semibold hover:bg-muted">{{ 'COMMON.RETRY' | translate }}</button>
      } @else { <p class="p-6 text-center text-muted-foreground" role="status">{{ 'COMMON.LOADING' | translate }}</p> }
    </div>
  </div>
  @if (asked()) { <app-confirm-dialog [question]="'DEPARTURES.LEAVE_QUESTION' | translate" yes="DEPARTURES.LEAVE" (answer)="answered($event)" /> }`,
})
export class DeparturePage {
  readonly id = input.required<string>();
  /** `?via=AMB-MARRAKECH-001`: who proposed it. */
  readonly via = input<string>();

  protected readonly departures = inject(DeparturesService);
  private readonly partners = inject(PartnerSpaceService);
  private readonly session = inject(Session);
  private readonly gate = inject(ClientGate);
  private readonly texts = inject(ErrorTexts);
  private readonly seo = inject(SeoService);
  private readonly notFound = injectNotFound();

  protected readonly read = rxResource({
    params: () => ({ id: this.id(), client: this.session.isClient() }),
    stream: ({ params }) => this.departures.one(params.id),
  });
  protected readonly departure = linkedSignal<Departure | undefined, Departure | undefined>({
    source: () => valueOf(this.read),
    // The page stays while it is read again.
    computation: (now, before) => now ?? (this.read.isLoading() && before?.value?.id === this.id() ? before.value : undefined),
  });
  /** A code nobody has any more says nothing: the departure is the same. */
  private readonly proposing = rxResource({
    params: () => this.via() || null,
    stream: ({ params }) => (params ? this.partners.proposer(params).pipe(catchError(() => of(null))) : of(null)),
  });
  protected readonly proposer = computed(() => this.departure()?.mine?.proposedBy ?? valueOf(this.proposing)?.name ?? '');
  protected readonly missing = computed(() => !!this.read.error() && ApiError.from(this.read.error()).code === 'NOT_FOUND');
  protected readonly failure = computed(() => (this.read.error() ? this.texts.of(this.read.error()) : ''));
  protected readonly joined = computed(() => this.departure()?.mine?.status === 'JOINED');
  protected readonly waiting = computed(() => this.departure()?.mine?.status === 'WAITING');
  /** Not that many places are left: they can wait for some to be given back. */
  protected readonly mustWait = computed(() => {
    const d = this.departure();
    return !!d && this.people() > d.maxPeople - d.peopleCount;
  });
  protected readonly started = computed(() => {
    const d = this.departure();
    // Morocco is at UTC+1 all year but for the month of Ramadan; the API has the last word.
    return !!d && (d.past || d.status === 'CANCELLED' || Date.parse(`${d.startDate}T${d.startTime}:00+01:00`) <= Date.now());
  });
  protected readonly choices = computed(() => {
    const d = this.departure();
    return Array.from({ length: d ? Math.min(MAX_SEATS, d.maxPeople) : 0 }, (_, i) => i + 1);
  });
  protected readonly people = signal(1);
  protected readonly note = signal('');
  protected readonly adult = signal(false);
  protected readonly shareName = signal(false);
  protected readonly asked = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  constructor() {
    effect(() => {
      if (this.missing()) return this.notFound();
      const d = this.departure();
      if (!d) return;
      this.seo.clearJsonLd();
      this.seo.apply({ title: `${d.title}, ${d.city} | MarocSphere`, description: d.description.slice(0, 160), path: `/departures/${d.id}` });
    });
  }

  protected join(): void {
    if (!this.adult()) return;
    this.error.set('');
    if (!this.gate.allow()) {
      if (this.gate.signedInOtherRole()) this.error.set('COMMON.CLIENTS_ONLY');
      return;
    }
    this.act(this.departures.join(this.id(), this.people(), this.note().trim() || null, this.mustWait(), this.via() || null, this.shareName()));
  }

  protected answered(yes: boolean): void {
    this.asked.set(false);
    if (yes) this.act(this.departures.leave(this.id()));
  }

  protected act(call: Observable<unknown>): void {
    this.busy.set(true);
    this.error.set('');
    call.subscribe({
      next: () => {
        this.busy.set(false);
        this.people.set(1);
        this.read.reload();
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.error.set(this.texts.of(err, ERRORS));
      },
    });
  }
}
