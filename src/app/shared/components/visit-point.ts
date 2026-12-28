import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { VisitPoint } from '@core/models/catalog';
import { directionsUrl } from '@shared/utils/place-route';

/** Where an artisan or a guide welcomes travellers, in their own words, with the way there. */
@Component({
  selector: 'app-visit-point',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-border bg-muted px-4 py-3 text-sm text-start">
      <div class="min-w-0 flex-1">
        <p class="font-semibold text-foreground">{{ label() | translate }}</p>
        @if (point().directions) { <p class="text-muted-foreground break-words">{{ point().directions }}</p> }
        @if (point().hours) { <p class="text-muted-foreground break-words">{{ point().hours }}</p> }
      </div>
      <a [href]="directionsUrl(point())" target="_blank" rel="noopener" class="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90">{{ 'CLIENT.GO_THERE' | translate }}</a>
    </div>
  `,
})
export class VisitPointCard {
  readonly point = input.required<VisitPoint>();
  readonly label = input.required<string>();
  protected readonly directionsUrl = directionsUrl;
}
