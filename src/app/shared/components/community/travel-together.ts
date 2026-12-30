import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { TravelGroup } from '@core/models/travel-group';
import { TravelGroupsService } from '@core/services/travel-groups.service';
import { NextDepartures } from '../departures/next-departures';
import { TravelCard } from './travel-card';

/** "Travel together" on the home page: how it works, and the next groups to leave. */
@Component({
  selector: 'app-travel-together',
  imports: [RouterLink, TranslatePipe, NextDepartures, TravelCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
  <div class="max-w-7xl mx-auto px-6 flex flex-col gap-10">
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-6">
      <div class="max-w-2xl">
        <p class="text-xs uppercase tracking-wider font-bold text-primary">{{ 'COMMUNITY.MENU' | translate }}</p>
        <h3 class="text-3xl lg:text-4xl font-heading font-bold mt-2">{{ 'TRAVEL.TITLE' | translate }}</h3>
        <p class="text-muted-foreground mt-3">{{ 'TRAVEL.SUBTITLE' | translate }}</p>
      </div>
      <a routerLink="/community/travel" class="self-start md:self-auto shrink-0 px-6 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-semibold inline-flex items-center gap-2">{{ 'TRAVEL.SEE_ALL' | translate }} <iconify-icon icon="lucide:arrow-right" class="rtl:rotate-180"></iconify-icon></a>
    </div>
    <ol class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      @for (s of steps; track s.key) {
      <li class="bg-card border border-border rounded-3xl p-5 flex flex-col gap-2">
        <iconify-icon [attr.icon]="s.icon" class="self-start text-2xl text-primary"></iconify-icon>
        <span class="font-heading font-bold">{{ s.key | translate }}</span>
        <span class="text-sm text-muted-foreground">{{ s.text | translate }}</span>
      </li>
      }
    </ol>
    @if (next().length) {
    <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      @for (g of next(); track g.id) { <li class="min-w-0"><app-travel-card [group]="g" /></li> }
    </ul>
    }
    <app-next-departures />
  </div>`,
})
export class TravelTogether {
  protected readonly steps = [
    { icon: 'lucide:search', key: 'TRAVEL.STEP_FIND', text: 'TRAVEL.STEP_FIND_TEXT' },
    { icon: 'lucide:message-circle', key: 'TRAVEL.STEP_TALK', text: 'TRAVEL.STEP_TALK_TEXT' },
    { icon: 'lucide:map', key: 'TRAVEL.STEP_PLAN', text: 'TRAVEL.STEP_PLAN_TEXT' },
    { icon: 'lucide:user-check', key: 'TRAVEL.STEP_GUIDE', text: 'TRAVEL.STEP_GUIDE_TEXT' },
  ];
  protected readonly next = signal<TravelGroup[]>([]);

  constructor() {
    inject(TravelGroupsService).list({ page: 1, limit: 3 }).subscribe({ next: ({ items }) => this.next.set(items), error: () => undefined });
  }
}
