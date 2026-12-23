import { valueOf } from '@shared/utils/resource';
import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { DecimalPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { CatalogService } from '@core/services/catalog.service';
import { FavoritesService } from '@core/services/favorites.service';
import { ClientGate } from '@core/auth/client-gate';
import { ApiError } from '@core/api/api-error';
import { SeoService } from '@core/seo/seo.service';
import { injectNotFound } from '@core/seo/not-found';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { avatarUrl, formatDuration, fullName, imageOr } from '@shared/utils/display.utils';

/** One guide experience (server-rendered); it replaces the legacy marketplace pop-up. */
@Component({
  selector: 'app-experience-page',
  imports: [RouterLink, TranslatePipe, MadPipe, DecimalPipe],
  templateUrl: './experience-page.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class ExperiencePage {
  readonly id = input.required<string>();

  private readonly catalog = inject(CatalogService);
  private readonly favorites = inject(FavoritesService);
  private readonly gate = inject(ClientGate);
  private readonly router = inject(Router);
  private readonly seo = inject(SeoService);
  private readonly notFound = injectNotFound();

  readonly experience = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.catalog.experience(params),
  });
  readonly missing = computed(() => {
    const error = this.experience.error();
    return !!error && ApiError.from(error).status === 404;
  });
  readonly images = computed(() => {
    const exp = valueOf(this.experience);
    if (!exp) return [];
    const urls = exp.images.length ? exp.images.map((i) => i.url) : [imageOr(exp.coverUrl)];
    return urls;
  });
  readonly programSteps = computed(() =>
    (valueOf(this.experience)?.program ?? '').split('\n').map((s) => s.trim()).filter(Boolean),
  );
  readonly actionError = signal('');

  readonly formatDuration = formatDuration;
  readonly fullName = fullName;
  readonly avatarUrl = avatarUrl;

  constructor() {
    effect(() => {
      const exp = valueOf(this.experience);
      if (exp) {
        this.seo.clearJsonLd();
        this.seo.apply({
          title: `${exp.title} | MarocSphere`,
          description: (exp.description ?? exp.title).slice(0, 160),
          path: `/experiences/${exp.id}`,
          image: exp.coverUrl ?? undefined,
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'TouristTrip',
            name: exp.title,
            description: exp.description ?? undefined,
            image: exp.coverUrl ?? undefined,
            offers: { '@type': 'Offer', price: (exp.pricePerPerson / 100).toFixed(2), priceCurrency: exp.currency },
          },
        });
      }
      if (this.missing()) this.notFound();
    });
  }

  isFavorite(): boolean {
    return this.favorites.isFavorite('EXPERIENCE', this.id());
  }

  toggleFavorite(): void {
    if (!this.gate.allow()) return this.refuse();
    this.favorites.toggle('EXPERIENCE', this.id()).subscribe({ error: () => this.actionError.set('COMMON.ERROR_GENERIC') });
  }

  book(): void {
    void this.router.navigate(['/book/experience', this.id()]);
  }

  chat(guideId: string): void {
    if (!this.gate.allow()) return this.refuse();
    this.gate.chatWith('GUIDE', guideId).subscribe({ error: () => this.actionError.set('COMMON.ERROR_GENERIC') });
  }

  private refuse(): void {
    if (this.gate.signedInOtherRole()) this.actionError.set('COMMON.CLIENTS_ONLY');
  }
}
