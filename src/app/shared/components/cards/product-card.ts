import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, booleanAttribute, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ProductCard } from '@core/models/catalog';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { badgeClasses, badgeIcon, badgeLabelKey, hasBadge } from '@shared/utils/badge.utils';
import { fullName } from '@shared/utils/display.utils';
import { HeartButton } from '../heart-button';
import { Photo } from '../photo';
import { Rating } from '../rating';
import { Approx } from '@shared/components/approx';

/** A product in a list: the price to buy it, the price of its workshop, or both. The page provides `ItemActions`. */
@Component({
  selector: 'app-product-card',
  imports: [RouterLink, TranslatePipe, MadPipe, HeartButton, Photo, Rating, Approx],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { class: 'block h-full' },
  template: `@let p = product();
  <article class="h-full bg-card border border-border rounded-3xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col group relative">
    <app-heart-button type="PRODUCT" [id]="p.id" class="absolute top-4 end-4 z-10" />
    <a [routerLink]="['/products', p.id]" class="relative aspect-[4/3] overflow-hidden bg-muted block" tabindex="-1" aria-hidden="true">
      <app-photo [sizes]="p.coverSizes" [url]="p.coverUrl" [first]="first()" class="w-full h-full group-hover:scale-105 transition-transform duration-500" />
      <span class="absolute bottom-4 start-4 bg-secondary text-secondary-foreground text-xs font-bold px-3 py-1 rounded-lg">{{ 'CATEGORY.' + p.category | translate }}</span>
      @if (hasBadge(p.sustainabilityBadge)) {
      <span class="absolute top-4 start-4 flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold shadow-md" [class]="badgeClasses(p.sustainabilityBadge)">
        <iconify-icon [icon]="badgeIcon(p.sustainabilityBadge)" class="text-sm"></iconify-icon> {{ badgeLabelKey(p.sustainabilityBadge) | translate }}
      </span>
      }
    </a>
    <div class="p-6 flex-1 flex flex-col gap-4">
      <div class="flex-1">
        <h3 class="font-heading font-bold text-lg text-foreground group-hover:text-primary transition-colors mb-1 break-words">
          <a [routerLink]="['/products', p.id]">{{ p.name }}</a>
        </h3>
        @if (!ownPage()) {
        <p class="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          <a [routerLink]="['/artisans', p.artisan.id]" class="hover:text-primary">{{ fullName(p.artisan.firstName, p.artisan.lastName) }}@if (p.artisan.city) { · {{ p.artisan.city }} }</a>
          <app-rating [of]="p.artisan" quiet />
        </p>
        }
      </div>
      <div class="border-t border-border/40 pt-4 space-y-2">
        @if (p.sale; as sale) {
        <div class="flex items-baseline justify-between gap-2">
          <span class="text-sm font-bold text-foreground">{{ sale.price | mad }} <app-approx [of]="sale.price" /></span>
          <span class="text-[11px] font-bold" [class.text-emerald-700]="sale.inStock" [class.text-amber-700]="!sale.inStock">
            {{ sale.inStock ? ('MARKETPLACE.IN_STOCK' | translate: { count: sale.stock }) : ('MARKETPLACE.OUT_OF_STOCK' | translate) }}
          </span>
        </div>
        }
        @if (p.workshop; as workshop) {
        <div class="flex items-baseline justify-between gap-2">
          <span class="text-sm font-bold text-foreground">{{ workshop.pricePerPerson | mad }}
            <span class="text-xs font-normal text-muted-foreground">{{ 'MARKETPLACE.PER_PERSON' | translate }}</span> <app-approx [of]="workshop.pricePerPerson" /></span>
          <span class="text-[11px] text-secondary font-bold">{{ 'MARKETPLACE.WORKSHOP' | translate }}</span>
        </div>
        }
      </div>
    </div>
  </article>`,
})
export class ProductCardView {
  readonly product = input.required<ProductCard>();
  /** On the artisan's own page: who made it is already said. */
  readonly ownPage = input(false, { transform: booleanAttribute });
  readonly first = input(false);
  protected readonly fullName = fullName;
  protected readonly badgeClasses = badgeClasses;
  protected readonly badgeIcon = badgeIcon;
  protected readonly badgeLabelKey = badgeLabelKey;
  protected readonly hasBadge = hasBadge;
}
