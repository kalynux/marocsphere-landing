import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { TravelGroup } from '@core/models/travel-group';
import { DatePipe } from '@shared/pipes/date-time.pipe';
import { LanguagesPipe } from '@shared/pipes/language.pipe';

/** A travel group in a list: where, when, how many places are left. */
@Component({
  selector: 'app-travel-card',
  imports: [RouterLink, TranslatePipe, DatePipe, LanguagesPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { class: 'block h-full' },
  template: `@let g = group();
    <a [routerLink]="['/community/travel', g.id]" class="h-full bg-card border border-border rounded-3xl p-5 flex flex-col gap-3 shadow-sm hover:border-primary">
      <span class="flex items-start justify-between gap-3">
        <span class="inline-flex items-center gap-1.5 text-xs font-semibold text-primary min-w-0"><iconify-icon icon="lucide:map-pin" class="shrink-0"></iconify-icon><bdi class="truncate">{{ g.city }}</bdi></span>
        @if (g.unread) { <span class="shrink-0 px-2 py-0.5 rounded-full bg-primary text-primary-foreground text-xs font-semibold">{{ 'TRAVEL.UNREAD' | translate: { count: g.unread } }}</span> }
        @else if (g.mine === 'REQUESTED' || g.mine === 'INVITED' || g.mine === 'MEMBER') { <span class="shrink-0 px-2 py-0.5 rounded-full bg-muted text-xs font-semibold">{{ (g.organisedByMe ? 'TRAVEL.ORGANISED_BY_ME' : 'TRAVEL.MINE_' + g.mine) | translate }}</span> }
      </span>
      <span dir="auto" class="font-heading font-bold text-lg break-words">{{ g.title }}</span>
      <span class="text-sm flex items-center gap-1.5"><iconify-icon icon="lucide:calendar" class="shrink-0"></iconify-icon>{{ g.startDate | msDate }} – {{ g.endDate | msDate }}</span>
      @if (g.description) { <span dir="auto" class="text-sm text-muted-foreground line-clamp-3 break-words">{{ g.description }}</span> }
      <span class="mt-auto pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span class="inline-flex items-center gap-1.5"><iconify-icon icon="lucide:users"></iconify-icon>
          @if (g.status === 'CLOSED' || g.past) { {{ 'TRAVEL.OVER' | translate }} }
          @else if (g.memberCount >= g.places) { {{ 'TRAVEL.FULL' | translate }} }
          @else { {{ 'TRAVEL.PLACES_LEFT' | translate: { count: g.places - g.memberCount, total: g.places } }} }
        </span>
        @if (g.languages.length) { <span>{{ g.languages | msLanguages }}</span> }
      </span>
    </a>`,
})
export class TravelCard {
  readonly group = input.required<TravelGroup>();
}
