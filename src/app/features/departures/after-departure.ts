import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';
import { of } from 'rxjs';
import { ErrorTexts } from '@core/api/error-texts';
import { Departure } from '@core/models/departure';
import { DeparturesService } from '@core/services/departures.service';
import { FormError } from '@shared/components/form-error/form-error';
import { StarPicker } from '@shared/components/star-picker';
import { DatePipe } from '@shared/pipes/date-time.pipe';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { valueOf } from '@shared/utils/resource';

/** Once the group has left: the agency's receipt, and what the traveller says of the outing. */
@Component({
  selector: 'app-after-departure',
  imports: [TranslatePipe, DatePipe, FormError, MadPipe, StarPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-4 text-sm' },
  template: `
    @if (receipt(); as r) {
    <section class="p-4 rounded-2xl border border-border flex flex-col gap-2">
      <h2 class="font-heading font-bold text-lg">{{ 'NETWORK.YOUR_RECEIPT' | translate }}</h2>
      <p class="text-xs text-muted-foreground"><bdi>{{ r.number }}</bdi> · {{ r.issuedAt | msDate }}</p>
      <p>{{ 'NETWORK.RECEIVED_BY' | translate }} <bdi class="font-semibold">{{ r.agencyName }}</bdi>, {{ 'NETWORK.LICENCE' | translate }} <bdi>{{ r.licenceNumber }}</bdi></p>
      <p class="text-xl font-bold">{{ r.total | mad }}</p>
      <p class="text-muted-foreground">{{ r.people }} × {{ r.pricePerPerson | mad }}</p>
      @if (r.lines.length) {
      <ul class="flex flex-col gap-1 pt-2 border-t border-border">
        @for (l of r.lines; track l.role) { <li>{{ 'NETWORK.ROLE_' + l.role | translate }}@if (l.name) { (<bdi>{{ l.name }}</bdi>) } : {{ l.amount | mad }} @if (l.amount) { {{ 'NETWORK.PER_' + l.per | translate }} }</li> }
      </ul>
      }
      <p class="text-xs text-muted-foreground">{{ 'NETWORK.NOT_AN_INVOICE' | translate }}</p>
    </section>
    }
    @if (departure().mine?.review; as v) {
    <p role="status" class="p-3 rounded-xl bg-muted">{{ 'NETWORK.REVIEW_THANKS' | translate }} <strong>{{ v.rating }}/5</strong></p>
    } @else if (departure().mine?.reviewable) {
    <form class="flex flex-col gap-3" (submit)="$event.preventDefault(); send()">
      <h2 class="font-heading font-bold text-lg">{{ 'NETWORK.HOW_WAS_IT' | translate }}</h2>
      <app-star-picker [(value)]="rating" />
      <fieldset class="flex flex-col gap-2"><legend class="font-semibold mb-1">{{ 'NETWORK.PRICE_QUESTION' | translate: { price: (departure().pricePerPerson | mad) } }}</legend>
        <label class="flex items-center gap-2"><input type="radio" name="price" [checked]="asShown() === true" (change)="asShown.set(true)" class="accent-primary" /> {{ 'NETWORK.PRICE_YES' | translate }}</label>
        <label class="flex items-center gap-2"><input type="radio" name="price" [checked]="asShown() === false" (change)="asShown.set(false)" class="accent-primary" /> {{ 'NETWORK.PRICE_NO' | translate }}</label>
      </fieldset>
      <label class="flex flex-col gap-1 font-semibold">{{ 'NETWORK.REVIEW_WORDS' | translate }}
        <textarea #words rows="3" maxlength="1000" dir="auto" (input)="text.set(words.value)" class="px-3 py-2.5 rounded-xl bg-background border border-border font-normal resize-y"></textarea></label>
      @if (departure().mine?.proposedBy; as name) {
      <label class="flex items-start gap-3"><input type="checkbox" [checked]="forProposer()" (change)="forProposer.set($any($event.target).checked)" class="mt-0.5 w-4 h-4 shrink-0 accent-primary" /> {{ 'NETWORK.REVIEW_FOR' | translate: { name } }}</label>
      }
      <app-form-error [text]="error()" />
      <button type="submit" [disabled]="busy() || !rating() || asShown() === null" class="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold disabled:opacity-50">{{ 'NETWORK.REVIEW_SEND' | translate }}</button>
    </form>
    }`,
})
export class AfterDeparture {
  readonly departure = input.required<Departure>();
  readonly changed = output<void>();

  private readonly departures = inject(DeparturesService);
  private readonly texts = inject(ErrorTexts);
  private readonly read = rxResource({
    params: () => (this.departure().mine?.hasReceipt ? this.departure().id : null),
    stream: ({ params }) => (params ? this.departures.receipt(params) : of(null)),
  });
  protected readonly receipt = computed(() => valueOf(this.read) ?? null);
  protected readonly rating = signal(0);
  protected readonly asShown = signal<boolean | null>(null);
  protected readonly text = signal('');
  protected readonly forProposer = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected send(): void {
    this.busy.set(true);
    this.error.set('');
    const review = { rating: this.rating(), text: this.text().trim() || null, priceAsShown: this.asShown()!, forProposer: this.forProposer() };
    this.departures.review(this.departure().id, review).subscribe({
      next: () => {
        this.busy.set(false);
        this.changed.emit();
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.error.set(this.texts.of(err));
      },
    });
  }
}
