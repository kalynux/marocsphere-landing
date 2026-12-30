import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Observable } from 'rxjs';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { ClientGate } from '@core/auth/client-gate';
import { Session } from '@core/auth/session';
import { TravelGroup } from '@core/models/travel-group';
import { injectNotFound } from '@core/seo/not-found';
import { SeoService } from '@core/seo/seo.service';
import { PlatformService } from '@core/services/platform.service';
import { TravelGroupsService } from '@core/services/travel-groups.service';
import { ConfirmDialog } from '@shared/components/confirm-dialog';
import { FormError } from '@shared/components/form-error/form-error';
import { ReportButton } from '@shared/components/report-button';
import { DatePipe } from '@shared/pipes/date-time.pipe';
import { LanguagesPipe } from '@shared/pipes/language.pipe';
import { valueOf } from '@shared/utils/resource';
import { TRAVEL_ERRORS } from '@shared/utils/travel-errors';
import { NotFound } from '../not-found/not-found';
import { TravelDiscussion } from './travel-discussion';
import { TravelMembers } from './travel-members';
import { TravelPlan } from './travel-plan';

type Tab = 'TALK' | 'PLAN' | 'PEOPLE';

/** A travel group (server-rendered): what it is and how to join; for its members, the discussion, the trip and the people. */
@Component({
  selector: 'app-travel-group-page',
  imports: [RouterLink, TranslatePipe, ConfirmDialog, DatePipe, FormError, LanguagesPipe, NotFound, ReportButton, TravelDiscussion, TravelMembers, TravelPlan],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
  @if (off()) { <app-not-found /> } @else {
  <div class="min-h-full w-full bg-background text-foreground font-sans">
    <div class="max-w-4xl mx-auto px-4 lg:px-8 py-8 flex flex-col gap-6">
      <a routerLink="/community/travel" [queryParams]="{ scope: group()?.mine ? 'MINE' : null }" class="text-xs text-muted-foreground hover:text-primary flex items-center gap-1 w-fit"><iconify-icon icon="lucide:arrow-left" class="rtl:rotate-180"></iconify-icon> {{ 'TRAVEL.TITLE' | translate }}</a>
      @if (missing()) {
      <div class="py-12 flex flex-col items-center gap-3 text-center">
        <iconify-icon icon="lucide:users" class="text-4xl text-muted-foreground"></iconify-icon>
        <h1 class="text-lg font-semibold">{{ 'TRAVEL.ERROR_GONE' | translate }}</h1>
        <a routerLink="/community/travel" class="underline text-sm font-semibold">{{ 'TRAVEL.SEE_ALL' | translate }}</a>
      </div>
      } @else if (group(); as g) {
      <header class="bg-card border border-border rounded-3xl p-5 sm:p-6 flex flex-col gap-4 shadow-sm">
        @if (g.hiddenReason) { <p class="p-3 rounded-xl bg-muted text-sm" role="status"><strong>{{ 'TRAVEL.HIDDEN' | translate }}</strong> <span dir="auto">{{ g.hiddenReason }}</span></p> }
        <h1 dir="auto" class="text-2xl sm:text-3xl font-heading font-bold break-words">{{ g.title }}</h1>
        <ul class="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <li class="inline-flex items-center gap-1.5"><iconify-icon icon="lucide:map-pin" class="text-primary"></iconify-icon><bdi>{{ g.city }}</bdi></li>
          <li class="inline-flex items-center gap-1.5"><iconify-icon icon="lucide:calendar" class="text-primary"></iconify-icon>{{ g.startDate | msDate }} – {{ g.endDate | msDate }}</li>
          <li class="inline-flex items-center gap-1.5"><iconify-icon icon="lucide:users" class="text-primary"></iconify-icon>{{ 'TRAVEL.TRAVELLERS' | translate: { count: g.memberCount, total: g.places } }}</li>
          @if (g.languages.length) { <li class="inline-flex items-center gap-1.5"><iconify-icon icon="lucide:languages" class="text-primary"></iconify-icon>{{ g.languages | msLanguages }}</li> }
        </ul>
        @if (g.organiser) { <p class="text-sm text-muted-foreground">{{ 'TRAVEL.ORGANISED_BY' | translate }} <bdi class="font-semibold text-foreground">{{ g.organiser }}</bdi></p> }
        @if (g.description) { <p dir="auto" class="text-sm whitespace-pre-line break-words">{{ g.description }}</p> }
        @if (g.changeToAccept && open()) {
        <div class="p-4 rounded-2xl border border-primary bg-primary/5 flex flex-col gap-3 text-sm" role="status">
          <p>{{ 'TRAVEL.CHANGED' | translate }}</p>
          <button type="button" (click)="act(groups.acceptChange(g.id))" [disabled]="busy()" class="self-start px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold">{{ 'TRAVEL.STILL_COME' | translate }}</button>
        </div>
        }
        <app-form-error [text]="error()" />
        <div class="flex flex-wrap items-center gap-3 text-sm font-semibold">
          @if (g.organisedByMe) {
            @if (open()) {
            <a [routerLink]="['/account/travel', g.id, 'edit']" class="px-4 py-2.5 rounded-xl border border-border hover:bg-muted inline-flex items-center gap-2"><iconify-icon icon="lucide:pencil"></iconify-icon> {{ 'TRAVEL.EDIT' | translate }}</a>
            <button type="button" (click)="asked.set('CLOSE')" [disabled]="busy()" class="px-4 py-2.5 rounded-xl border border-border hover:bg-muted">{{ 'TRAVEL.CLOSE' | translate }}</button>
            }
          } @else if (g.mine === 'MEMBER') {
            <button type="button" (click)="asked.set('LEAVE')" [disabled]="busy()" class="px-4 py-2.5 rounded-xl border border-border hover:bg-muted">{{ 'TRAVEL.LEAVE' | translate }}</button>
          } @else if (g.mine === 'REQUESTED') {
            <p class="font-normal" role="status">{{ 'TRAVEL.REQUEST_SENT' | translate }}</p>
            <button type="button" (click)="act(groups.leave(g.id))" [disabled]="busy()" class="underline">{{ 'TRAVEL.TAKE_BACK' | translate }}</button>
          }
          @if (!g.organisedByMe) { <app-report-button itemType="TRIP" [itemId]="g.id" /> }
        </div>
        @if (canAsk()) {
        <form class="border-t border-border pt-4 flex flex-col gap-3 text-sm" (submit)="$event.preventDefault(); join()">
          <h2 class="font-heading font-bold text-lg">{{ (g.mine === 'INVITED' ? 'TRAVEL.YOU_ARE_INVITED' : 'TRAVEL.JOIN_TITLE') | translate }}</h2>
          @if (g.mine !== 'INVITED') {
          <label class="flex flex-col gap-1 font-semibold">{{ 'TRAVEL.NOTE' | translate }}
            <textarea rows="3" maxlength="500" dir="auto" [value]="note()" (input)="note.set($any($event.target).value)" [placeholder]="'TRAVEL.NOTE_EXAMPLE' | translate" class="px-4 py-2.5 rounded-xl bg-background border border-border font-normal resize-y"></textarea></label>
          }
          <label class="flex items-start gap-3 cursor-pointer"><input type="checkbox" [checked]="adult()" (change)="adult.set($any($event.target).checked)" class="mt-0.5 w-4 h-4 shrink-0 accent-primary" /> {{ 'TRAVEL.ADULT' | translate }}</label>
          <div class="flex flex-wrap gap-2 font-semibold">
            <button type="submit" [disabled]="!adult() || busy()" class="px-5 py-3 rounded-xl bg-primary text-primary-foreground disabled:opacity-50">{{ (g.mine === 'INVITED' ? 'TRAVEL.ACCEPT_INVITATION' : 'TRAVEL.ASK') | translate }}</button>
            @if (g.mine === 'INVITED') { <button type="button" (click)="act(groups.leave(g.id))" [disabled]="busy()" class="px-5 py-3 rounded-xl border border-border hover:bg-muted">{{ 'TRAVEL.DECLINE' | translate }}</button> }
          </div>
        </form>
        } @else if (!open()) { <p class="text-sm text-muted-foreground">{{ 'TRAVEL.READ_ONLY' | translate }}</p> }
        @else if (g.mine === 'DECLINED' || g.mine === 'REMOVED') { <p class="text-sm text-muted-foreground">{{ 'TRAVEL.ERROR_REFUSED' | translate }}</p> }
        @else if (!member() && g.mine !== 'REQUESTED') { <p class="text-sm text-muted-foreground">{{ 'TRAVEL.ERROR_FULL' | translate }}</p> }
      </header>

      @if (member()) {
      <div class="flex gap-2 overflow-x-auto text-sm font-semibold" role="group" [attr.aria-label]="g.title">
        @for (t of tabs; track t.id) {
        <button type="button" (click)="tab.set(t.id)" [attr.aria-pressed]="tab() === t.id" class="shrink-0 px-4 py-2.5 rounded-full border inline-flex items-center gap-2" [class]="tab() === t.id ? 'bg-foreground text-background border-foreground' : 'border-border hover:border-primary'"><iconify-icon [attr.icon]="t.icon"></iconify-icon> {{ t.label | translate }}</button>
        }
      </div>
      @switch (tab()) {
        @case ('TALK') { <app-travel-discussion [groupId]="g.id" [open]="open()" /> }
        @case ('PLAN') { <app-travel-plan [group]="g" [open]="open()" /> }
        @case ('PEOPLE') { <app-travel-members [group]="g" [open]="open()" (changed)="read.reload()" /> }
      }
      }

      <section class="bg-muted/60 rounded-3xl p-5 flex flex-col gap-2 text-sm">
        <h2 class="font-heading font-bold flex items-center gap-2"><iconify-icon icon="lucide:shield-check" class="text-primary"></iconify-icon> {{ 'TRAVEL.SAFETY' | translate }}</h2>
        <ul class="list-disc ps-5 flex flex-col gap-1 text-muted-foreground">
          <li>{{ 'TRAVEL.SAFETY_MEET' | translate }}</li>
          <li>{{ 'TRAVEL.SAFETY_TELL' | translate }}</li>
          <li>{{ 'TRAVEL.SAFETY_MONEY' | translate }}</li>
          <li>{{ 'TRAVEL.SAFETY_REPORT' | translate }}</li>
        </ul>
      </section>
      } @else if (failure()) {
      <app-form-error [text]="failure()" />
      <button type="button" (click)="read.reload()" class="self-start px-4 py-2 rounded-xl bg-card border border-border text-sm font-semibold hover:bg-muted">{{ 'COMMON.RETRY' | translate }}</button>
      } @else { <p class="p-6 text-center text-muted-foreground" role="status">{{ 'COMMON.LOADING' | translate }}</p> }
    </div>
  </div>
  @if (asked(); as a) { <app-confirm-dialog [question]="(a === 'CLOSE' ? 'TRAVEL.CLOSE_QUESTION' : 'TRAVEL.LEAVE_QUESTION') | translate" [yes]="a === 'CLOSE' ? 'TRAVEL.CLOSE' : 'TRAVEL.LEAVE'" (answer)="answered($event)" /> }
  }`,
})
export class TravelGroupPage {
  readonly id = input.required<string>();

  protected readonly groups = inject(TravelGroupsService);
  private readonly platform = inject(PlatformService);
  private readonly session = inject(Session);
  private readonly gate = inject(ClientGate);
  private readonly router = inject(Router);
  private readonly texts = inject(ErrorTexts);
  private readonly seo = inject(SeoService);
  private readonly notFound = injectNotFound();

  protected readonly tabs: { id: Tab; label: string; icon: string }[] = [
    { id: 'TALK', label: 'TRAVEL.DISCUSSION', icon: 'lucide:message-circle' },
    { id: 'PLAN', label: 'TRAVEL.PLAN', icon: 'lucide:map' },
    { id: 'PEOPLE', label: 'TRAVEL.PEOPLE', icon: 'lucide:users' },
  ];
  protected readonly read = rxResource({
    params: () => ({ id: this.id(), client: this.session.isClient() }),
    stream: ({ params }) => this.groups.one(params.id),
  });
  private readonly code = computed(() => (this.read.error() ? ApiError.from(this.read.error()).code : ''));
  protected readonly group = linkedSignal<TravelGroup | undefined, TravelGroup | undefined>({
    source: () => valueOf(this.read),
    // The page stays while it is read again.
    computation: (now, before) => now ?? (this.read.isLoading() && before?.value?.id === this.id() ? before.value : undefined),
  });
  protected readonly off = computed(() => this.platform.communityOff() || this.code() === 'COMMUNITY_DISABLED');
  protected readonly missing = computed(() => this.code() === 'NOT_FOUND');
  protected readonly failure = computed(() => (this.read.error() ? this.texts.of(this.read.error()) : ''));
  protected readonly member = computed(() => this.group()?.mine === 'MEMBER');
  protected readonly open = computed(() => {
    const g = this.group();
    return !!g && g.status === 'OPEN' && !g.past && !g.hiddenReason;
  });
  protected readonly canAsk = computed(() => {
    const g = this.group();
    return !!g && this.open() && g.memberCount < g.places && (g.mine === null || g.mine === 'LEFT' || g.mine === 'INVITED');
  });
  protected readonly tab = signal<Tab>('TALK');
  protected readonly note = signal('');
  protected readonly adult = signal(false);
  protected readonly asked = signal<'CLOSE' | 'LEAVE' | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  constructor() {
    effect(() => {
      if (this.missing() || this.off()) return this.notFound();
      const g = this.group();
      if (!g) return;
      this.seo.clearJsonLd();
      // Dates and plans of private people: for who looks for company, not for search engines.
      this.seo.apply({ title: `${g.title} | MarocSphere`, description: g.description ?? `${g.city}, ${g.startDate} – ${g.endDate}`, path: `/community/travel/${g.id}`, noindex: true });
    });
  }

  protected join(): void {
    if (!this.adult()) return;
    this.error.set('');
    if (!this.gate.allow()) {
      if (this.gate.signedInOtherRole()) this.error.set('COMMON.CLIENTS_ONLY');
      return;
    }
    const g = this.group()!;
    this.act(g.mine === 'INVITED' ? this.groups.acceptInvitation(g.id) : this.groups.ask(g.id, this.note().trim() || null));
  }

  protected answered(yes: boolean): void {
    const asked = this.asked();
    this.asked.set(null);
    if (!yes) return;
    if (asked === 'CLOSE') this.act(this.groups.close(this.id()));
    else this.act(this.groups.leave(this.id()), () => void this.router.navigate(['/community/travel'], { queryParams: { scope: 'MINE' } }));
  }

  protected act(call: Observable<unknown>, then: () => void = () => this.read.reload()): void {
    this.busy.set(true);
    this.error.set('');
    call.subscribe({
      next: () => {
        this.busy.set(false);
        then();
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.error.set(this.texts.of(err, TRAVEL_ERRORS));
      },
    });
  }
}
