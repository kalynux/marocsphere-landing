import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';
import { forkJoin } from 'rxjs';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { SeoService } from '@core/seo/seo.service';
import { PartnerSpaceService } from '@core/services/partner-space.service';
import { FormError } from '@shared/components/form-error/form-error';
import { valueOf } from '@shared/utils/resource';
import { ProposedDeparture } from './proposed-departure';
import { RunDeparture } from './run-departure';

/**
 * The private page of a host, an ambassador, an animator or an agency: no account. The secret stays after the `#` of
 * their link, which no server ever receives, so that they can keep the page among their favourites.
 */
@Component({
  selector: 'app-partner-space-page',
  imports: [TranslatePipe, FormError, ProposedDeparture, RunDeparture],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <div class="min-h-full w-full bg-background text-foreground font-sans">
    <div class="max-w-3xl mx-auto px-4 py-8 flex flex-col gap-6">
      @if (refused()) {
      <div class="py-12 text-center flex flex-col gap-3">
        <h1 class="text-2xl font-heading font-bold">{{ 'NETWORK.LINK_REFUSED' | translate }}</h1>
        <p class="text-muted-foreground">{{ 'NETWORK.LINK_REFUSED_TEXT' | translate }}</p>
      </div>
      } @else if (shown(); as s) {
      <header class="flex flex-col gap-3">
        <p class="text-sm font-semibold text-primary">{{ 'NETWORK.KIND_' + s.me.kind | translate }}</p>
        <h1 class="text-3xl font-heading font-bold"><bdi>{{ s.me.name }}</bdi></h1>
        <p class="text-sm">{{ 'NETWORK.DO_' + s.me.kind | translate }}</p>
        <dl class="grid grid-cols-3 gap-2 text-center">
          @for (n of numbers(); track n.key) { <div class="p-3 rounded-2xl bg-card border border-border flex flex-col-reverse"><dt class="text-xs text-muted-foreground">{{ n.key | translate }}</dt><dd class="text-2xl font-bold">{{ n.value }}</dd></div> }
        </dl>
        @if (proposes()) { <p class="text-xs text-muted-foreground">{{ 'NETWORK.YOUR_CODE' | translate }} <bdi class="font-semibold text-foreground">{{ s.me.code }}</bdi></p> }
        <p class="text-xs text-muted-foreground">{{ 'NETWORK.KEEP_LINK' | translate }}</p>
      </header>
      @for (d of s.departures; track d.departure.id) {
      <article class="bg-card border border-border rounded-3xl p-5 flex flex-col gap-4 shadow-sm">
        @if (proposes()) { <app-proposed-departure [of]="d" [me]="s.me" /> } @else { <app-run-departure [of]="d" [me]="s.me" [key]="key" (changed)="read.reload()" /> }
        @if (reporting() === d.departure.id) {
        <form (submit)="$event.preventDefault(); report(d.departure.id, words.value)" class="flex flex-col gap-3 text-sm">
          <label class="flex flex-col gap-1 font-semibold">{{ 'NETWORK.REPORT_LABEL' | translate }}
            <textarea #words rows="3" required maxlength="1000" dir="auto" class="px-3 py-2.5 rounded-xl bg-background border border-border font-normal resize-y"></textarea></label>
          <app-form-error [text]="error()" />
          <button type="submit" [disabled]="busy()" class="self-start px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold disabled:opacity-50">{{ 'NETWORK.REPORT_SEND' | translate }}</button>
        </form>
        } @else if (reported() === d.departure.id) { <p role="status" class="text-sm font-semibold">{{ 'NETWORK.REPORTED' | translate }}</p> }
        @else { <button type="button" (click)="reporting.set(d.departure.id); error.set('')" class="self-start text-sm underline">{{ 'NETWORK.REPORT' | translate }}</button> }
      </article>
      } @empty { <p class="p-6 rounded-3xl bg-muted text-center">{{ 'NETWORK.NO_DEPARTURE' | translate }}</p> }
      } @else if (failure()) {
      <app-form-error [text]="failure()" />
      <button type="button" (click)="read.reload()" class="self-start px-4 py-2 rounded-xl bg-card border border-border text-sm font-semibold hover:bg-muted">{{ 'COMMON.RETRY' | translate }}</button>
      } @else { <p class="p-6 text-center text-muted-foreground" role="status">{{ 'COMMON.LOADING' | translate }}</p> }
    </div>
  </div>`,
})
export class PartnerSpacePage {
  private readonly space = inject(PartnerSpaceService);
  private readonly texts = inject(ErrorTexts);
  protected readonly key = /^#key=(.+)$/.exec(window.location.hash)?.[1] ?? '';

  protected readonly read = rxResource({
    stream: () => forkJoin({ me: this.space.me(this.key), departures: this.space.departures(this.key) }),
  });
  /** The page stays while it is read again. */
  protected readonly shown = linkedSignal<ReturnType<typeof this.value>, ReturnType<typeof this.value>>({
    source: () => this.value(),
    computation: (now, before) => now ?? before?.value,
  });
  protected readonly refused = computed(() => !!this.read.error() && ApiError.from(this.read.error()).code === 'NETWORK_KEY_INVALID');
  protected readonly failure = computed(() => (this.read.error() ? this.texts.of(this.read.error()) : ''));
  protected readonly proposes = computed(() => ['HOST', 'AMBASSADOR', 'SHOWCASE'].includes(this.shown()?.me.kind ?? ''));
  protected readonly numbers = computed(() => {
    const me = this.shown()?.me;
    return me ? [
      { key: 'NETWORK.COUNT_DEPARTURES', value: me.departures },
      { key: 'NETWORK.COUNT_JOINED', value: me.people },
      { key: 'NETWORK.COUNT_PRESENT', value: me.present },
    ] : [];
  });
  protected readonly reporting = signal('');
  protected readonly reported = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  constructor() {
    inject(SeoService).apply({ title: 'MarocSphere', description: '', path: '/partner-space', noindex: true });
  }

  private value() {
    return valueOf(this.read);
  }

  protected report(id: string, text: string): void {
    if (!text.trim()) return;
    this.busy.set(true);
    this.error.set('');
    this.space.report(this.key, id, text.trim()).subscribe({
      next: () => {
        this.busy.set(false);
        this.reporting.set('');
        this.reported.set(id);
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.error.set(this.texts.of(err));
      },
    });
  }
}
