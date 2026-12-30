import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, computed, input, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { PartnerMe, SpaceDeparture } from '@core/models/network';
import { DepartureState } from '@shared/components/departures/departure-state';
import { DatePipe } from '@shared/pipes/date-time.pipe';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { MessageKind, MessageLang, hostMessage, messageKinds } from './host-messages';

/** A departure for who proposes it: their link, the messages they send themselves, and who joined with their code. */
@Component({
  selector: 'app-proposed-departure',
  imports: [TranslatePipe, DatePipe, DepartureState, MadPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { class: 'flex flex-col gap-4' },
  template: `@let d = of().departure;
    <header class="flex flex-col gap-1">
      <h2 dir="auto" class="text-xl font-heading font-bold break-words">{{ d.title }}</h2>
      <p class="text-sm text-muted-foreground">{{ d.startDate | msDate }} · <bdi>{{ d.startTime }}</bdi> · <bdi>{{ d.city }}</bdi> · {{ d.pricePerPerson | mad }} {{ 'MARKETPLACE.PER_PERSON' | translate }}</p>
    </header>
    <app-departure-state [departure]="d" />
    <p class="p-3 rounded-xl bg-muted text-sm"><strong>{{ 'NETWORK.CAME_WITH_YOU' | translate: { count: of().people } }}</strong>
      @for (t of named(); track t.seatId) { <span class="block"><bdi>{{ t.name }}</bdi> ({{ t.people }})@if (t.status === 'WAITING') { · {{ 'NETWORK.WAITING' | translate }} }</span> }
      @if (hidden()) { <span class="block text-muted-foreground">{{ 'NETWORK.NAMES_HIDDEN' | translate }}</span> }
    </p>
    @if (kinds().length) {
    <div class="flex flex-col gap-3 text-sm">
      <div class="flex flex-wrap items-center gap-2">
        <h3 class="font-semibold me-auto">{{ 'NETWORK.MESSAGE' | translate }}</h3>
        @for (l of langs; track l) { <button type="button" (click)="lang.set(l)" [attr.aria-pressed]="lang() === l" class="px-3 py-1.5 rounded-lg border border-border font-semibold uppercase" [class.bg-foreground]="lang() === l" [class.text-background]="lang() === l">{{ l }}</button> }
      </div>
      @if (kinds().length > 1) {
      <div class="flex flex-wrap gap-2">@for (k of kinds(); track k) { <button type="button" (click)="chosen.set(k)" [attr.aria-pressed]="kind() === k" class="px-3 py-1.5 rounded-lg border border-border" [class.border-primary]="kind() === k" [class.font-semibold]="kind() === k">{{ 'NETWORK.MESSAGE_' + k | translate }}</button> }</div>
      }
      <p dir="ltr" class="p-3 rounded-xl border border-border whitespace-pre-line break-words select-all">{{ text() }}</p>
      <div class="flex flex-wrap gap-2 font-semibold">
        <a [href]="whatsapp()" target="_blank" rel="noopener noreferrer" class="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground inline-flex items-center gap-2"><iconify-icon icon="lucide:message-circle"></iconify-icon> {{ 'NETWORK.WHATSAPP' | translate }}</a>
        <button type="button" (click)="copy(text())" class="px-4 py-2.5 rounded-xl border border-border hover:bg-muted">{{ 'NETWORK.COPY' | translate }}</button>
        <button type="button" (click)="copy(link())" class="px-4 py-2.5 rounded-xl border border-border hover:bg-muted">{{ 'NETWORK.COPY_LINK' | translate }}</button>
      </div>
      @if (copied(); as key) { <p role="status" class="text-muted-foreground">{{ key | translate }}</p> }
      <p class="text-xs text-muted-foreground">{{ 'NETWORK.YOU_SEND' | translate }}</p>
    </div>
    }
    @for (r of of().reviews; track $index) {
    <blockquote class="p-3 rounded-xl border border-border text-sm"><strong>{{ r.rating }}/5</strong>@if (r.text) { <span dir="auto" class="block whitespace-pre-line break-words">{{ r.text }}</span> }</blockquote>
    }`,
})
export class ProposedDeparture {
  readonly of = input.required<SpaceDeparture>();
  readonly me = input.required<PartnerMe>();

  protected readonly langs: MessageLang[] = ['fr', 'en'];
  protected readonly lang = signal<MessageLang>('fr');
  protected readonly chosen = signal<MessageKind | null>(null);
  protected readonly copied = signal('');
  protected readonly kinds = computed(() => messageKinds(this.of()));
  protected readonly kind = computed(() => (this.chosen() && this.kinds().includes(this.chosen()!) ? this.chosen()! : this.kinds()[0]));
  protected readonly named = computed(() => this.of().travellers.filter((t) => t.name));
  protected readonly hidden = computed(() => this.of().travellers.some((t) => !t.name));
  protected readonly link = computed(() => `${window.location.origin}/departures/${this.of().departure.id}?via=${this.me().code}`);
  protected readonly text = computed(() => hostMessage(this.kind(), this.lang(), this.of(), this.me().name, this.link()));
  protected readonly whatsapp = computed(() => `https://wa.me/?text=${encodeURIComponent(this.text())}`);

  protected copy(text: string): void {
    const byHand = () => this.copied.set('NETWORK.COPY_BY_HAND');
    if (!navigator.clipboard) return byHand();
    navigator.clipboard.writeText(text).then(() => this.copied.set('NETWORK.COPIED'), byHand);
  }
}
