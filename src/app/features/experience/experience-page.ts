import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { CatalogService } from '@core/services/catalog.service';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { SeoService } from '@core/seo/seo.service';
import { injectNotFound } from '@core/seo/not-found';
import { Moments } from '@shared/components/community/moments';
import { FormError } from '@shared/components/form-error/form-error';
import { Gallery } from '@shared/components/gallery';
import { HeartButton } from '@shared/components/heart-button';
import { Rating } from '@shared/components/rating';
import { ReportButton } from '@shared/components/report-button';
import { LanguagesPipe } from '@shared/pipes/language.pipe';
import { DurationPipe } from '@shared/pipes/date-time.pipe';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { avatarUrl, fullName } from '@shared/utils/display.utils';
import { ItemActions } from '@shared/utils/item-actions';
import { valueOf } from '@shared/utils/resource';
import { Approx } from '@shared/components/approx';

/** One guide experience (server-rendered); it replaces the legacy marketplace pop-up. */
@Component({
  selector: 'app-experience-page',
  imports: [RouterLink, TranslatePipe, MadPipe, DurationPipe, LanguagesPipe, FormError, Gallery, HeartButton, Moments, Rating, ReportButton, Approx],
  providers: [ItemActions],
  templateUrl: './experience-page.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class ExperiencePage {
  readonly id = input.required<string>();

  private readonly catalog = inject(CatalogService);
  private readonly seo = inject(SeoService);
  private readonly texts = inject(ErrorTexts);
  private readonly notFound = injectNotFound();
  protected readonly actions = inject(ItemActions);

  readonly experience = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.catalog.experience(params),
  });
  readonly missing = computed(() => {
    const error = this.experience.error();
    return !!error && ApiError.from(error).status === 404;
  });
  protected readonly failure = computed(() => {
    const error = this.experience.error();
    return error ? this.texts.of(error) : '';
  });
  readonly programSteps = computed(() =>
    (valueOf(this.experience)?.program ?? '').split('\n').map((s) => s.trim()).filter(Boolean),
  );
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
}
