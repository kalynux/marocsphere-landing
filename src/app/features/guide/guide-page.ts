import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, input, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { CatalogService } from '@core/services/catalog.service';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { ExperienceCard } from '@core/models/catalog';
import { SeoService } from '@core/seo/seo.service';
import { injectNotFound } from '@core/seo/not-found';
import { ExperienceCardView } from '@shared/components/cards/experience-card';
import { Moments } from '@shared/components/community/moments';
import { NextDepartures } from '@shared/components/departures/next-departures';
import { FormError } from '@shared/components/form-error/form-error';
import { HeartButton } from '@shared/components/heart-button';
import { ListFoot } from '@shared/components/list-foot';
import { Rating } from '@shared/components/rating';
import { ReportButton } from '@shared/components/report-button';
import { ReviewList } from '@shared/components/review-list';
import { VisitPointCard } from '@shared/components/visit-point';
import { LanguagesPipe } from '@shared/pipes/language.pipe';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { avatarUrl, fullName } from '@shared/utils/display.utils';
import { ItemActions } from '@shared/utils/item-actions';
import { pagedList } from '@shared/utils/paged-list';
import { valueOf } from '@shared/utils/resource';
import { Approx } from '@shared/components/approx';

/** A guide's public page (server-rendered): profile, experiences, private tour, reviews. */
@Component({
  selector: 'app-guide-page',
  imports: [RouterLink, TranslatePipe, MadPipe, LanguagesPipe, ExperienceCardView, FormError, HeartButton, ListFoot, Moments, NextDepartures, Rating, ReportButton, ReviewList, VisitPointCard, Approx],
  providers: [ItemActions],
  templateUrl: './guide-page.html',
  styleUrls: ['./guide-page.css'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class GuidePage {
  readonly id = input.required<string>();

  private readonly catalog = inject(CatalogService);
  private readonly seo = inject(SeoService);
  private readonly texts = inject(ErrorTexts);
  private readonly notFound = injectNotFound();
  protected readonly actions = inject(ItemActions);

  readonly guideRes = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.catalog.guide(params),
  });
  readonly guide = computed(() => valueOf(this.guideRes) ?? null);
  readonly experiences = pagedList<ExperienceCard>((page) => this.catalog.guideExperiences(this.id(), { page, limit: 12 }));
  readonly missing = computed(() => {
    const error = this.guideRes.error();
    return !!error && ApiError.from(error).status === 404;
  });
  protected readonly failure = computed(() => {
    const error = this.guideRes.error();
    return !error ? '' : this.missing() ? 'GUIDE_PROFILE.GUIDE_NOT_FOUND' : this.texts.of(error);
  });
  readonly displayName = computed(() => {
    const g = this.guide();
    return g ? fullName(g.firstName, g.lastName) : '';
  });

  readonly avatarUrl = avatarUrl;

  constructor() {
    effect(() => {
      this.id();
      untracked(() => this.experiences.reload());
    });
    effect(() => {
      const g = this.guide();
      if (g) {
        const name = fullName(g.firstName, g.lastName);
        this.seo.clearJsonLd();
        this.seo.apply({
          title: `${name} | MarocSphere`,
          description: (g.bio ?? `${name}${g.city ? ', ' + g.city : ''}`).slice(0, 160),
          path: `/guides/${g.id}`,
          type: 'profile',
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'Person',
            name,
            jobTitle: 'Tour guide',
            knowsLanguage: g.languages,
            address: g.city ? { '@type': 'PostalAddress', addressLocality: g.city, addressCountry: 'MA' } : undefined,
          },
        });
      }
      if (this.missing()) this.notFound();
    });
  }
}
