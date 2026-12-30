import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { of } from 'rxjs';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { injectNotFound } from '@core/seo/not-found';
import { SeoService } from '@core/seo/seo.service';
import { DeparturesService } from '@core/services/departures.service';
import { PassportsService } from '@core/services/passports.service';
import { FormError } from '@shared/components/form-error/form-error';
import { Photo } from '@shared/components/photo';
import { valueOf } from '@shared/utils/resource';

/**
 * What the QR code stuck on an object opens (server-rendered, made for a phone): the facts, each declared or verified on a
 * day, and the way to the workshop. Never a medal, never "certified".
 */
@Component({
  selector: 'app-passport-page',
  imports: [DatePipe, RouterLink, TranslatePipe, FormError, Photo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div class="min-h-full w-full bg-background text-foreground font-sans">
      @if (shown(); as p) {
      <article class="max-w-xl mx-auto sm:my-8 bg-card sm:border sm:border-border sm:rounded-3xl overflow-hidden">
        <header class="bg-primary text-primary-foreground px-5 py-6 flex flex-col gap-2">
          <p class="text-sm font-semibold">{{ 'PASSPORT.NUMBER' | translate: { number: p.number } }}</p>
          <h1 dir="auto" class="text-3xl font-heading font-bold break-words">{{ p.name }}</h1>
          <p>@if (p.uniquePiece) { {{ 'PASSPORT.UNIQUE' | translate }} } {{ 'PASSPORT.INTRO' | translate }}</p>
        </header>
        @if (p.coverUrl) { <app-photo [sizes]="p.coverSizes" [url]="p.coverUrl" [alt]="p.name" first width="(min-width: 640px) 36rem, 100vw" class="aspect-[4/3] bg-muted" /> }

        <section class="px-5 py-7">
          <h2 class="text-2xl font-heading font-bold mb-3">{{ 'PASSPORT.FACTS' | translate }}</h2>
          <dl>
            @for (f of p.facts; track f.kind) {
            <div class="py-4 border-t border-border flex flex-col items-start gap-1.5">
              <dt class="text-sm text-muted-foreground">{{ 'PASSPORT.FACT_' + f.kind | translate }}</dt>
              <dd dir="auto" class="text-lg font-semibold break-words max-w-full">{{ f.value }}</dd>
              @if (f.verifiedOn) {
              <dd class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-green-800 text-white text-sm font-semibold"><iconify-icon icon="lucide:check"></iconify-icon> {{ 'PASSPORT.VERIFIED_ON' | translate: { date: (f.verifiedOn | date: 'dd/MM/yyyy') } }}</dd>
              } @else {
              <dd class="px-2.5 py-1 rounded-md border border-dashed border-foreground/50 text-sm font-semibold">{{ 'PASSPORT.DECLARED_ON' | translate: { date: (f.declaredOn | date: 'dd/MM/yyyy') } }}</dd>
              }
            </div>
            }
          </dl>
        </section>

        <section class="px-5 py-7 bg-muted flex flex-col gap-3">
          <h2 class="text-2xl font-heading font-bold">{{ 'PASSPORT.MEANING' | translate }}</h2>
          <p>{{ 'PASSPORT.MEANING_DECLARED' | translate }}</p>
          <p>{{ 'PASSPORT.MEANING_VERIFIED' | translate }}</p>
        </section>

        @if (p.words) {
        <section class="px-5 py-7 flex flex-col gap-3">
          <h2 class="text-2xl font-heading font-bold">{{ 'PASSPORT.WORDS' | translate }}</h2>
          <blockquote dir="auto" class="whitespace-pre-line break-words">{{ p.words }}</blockquote>
        </section>
        }

        @if (workshop(); as link) {
        <section class="px-5 py-7 bg-green-900 text-white flex flex-col gap-4">
          <h2 class="text-2xl font-heading font-bold">{{ 'PASSPORT.VISIT' | translate }}</h2>
          @if (next(); as d) {
          <p>{{ 'PASSPORT.NEXT' | translate: { date: (d.startDate | date: 'dd/MM/yyyy') } }}
            @if (d.status === 'CONFIRMED') { {{ 'PASSPORT.GUARANTEED' | translate }} } @else { {{ 'PASSPORT.MISSING' | translate: { count: d.minPeople - d.peopleCount } }} }
            {{ 'PASSPORT.PAY_THERE' | translate }}</p>
          }
          <a [routerLink]="link" class="min-h-13 px-4 py-3 rounded-xl bg-white text-green-900 font-bold text-center">{{ (next() ? 'PASSPORT.SEE_DEPARTURE' : 'PASSPORT.SEE_WORKSHOP') | translate }}</a>
        </section>
        }

        <section class="px-5 py-7 flex flex-col gap-4">
          <h2 class="text-2xl font-heading font-bold">{{ 'PASSPORT.MISTAKE' | translate }}</h2>
          <p>{{ 'PASSPORT.MISTAKE_TEXT' | translate }}</p>
          <a [href]="'mailto:hello@marocsphere.com?subject=Passeport%20' + p.number" class="px-4 py-3 rounded-xl border-2 border-primary text-primary font-bold text-center">{{ 'PASSPORT.REPORT' | translate }}</a>
          <p class="text-sm text-muted-foreground">{{ 'PASSPORT.UPDATED' | translate: { date: (p.updatedAt | date: 'dd/MM/yyyy') } }} {{ 'PASSPORT.NOT_A_LABEL' | translate }}</p>
        </section>
      </article>
      } @else if (missing()) {
      <div class="max-w-xl mx-auto px-5 py-16 text-center flex flex-col gap-4">
        <h1 class="text-2xl font-heading font-bold">{{ 'PASSPORT.NOT_FOUND' | translate }}</h1>
        <p class="text-muted-foreground">{{ 'PASSPORT.NOT_FOUND_TEXT' | translate }}</p>
        <a routerLink="/marketplace" class="underline font-semibold">{{ 'PRODUCT_DETAILS.MARKETPLACE' | translate }}</a>
      </div>
      } @else if (failure()) {
      <div class="max-w-xl mx-auto px-5 py-16"><app-form-error [text]="failure()" /></div>
      }
    </div>
  `,
})
export class PassportPage {
  readonly number = input.required<string>();

  private readonly passports = inject(PassportsService);
  private readonly departures = inject(DeparturesService);
  private readonly seo = inject(SeoService);
  private readonly texts = inject(ErrorTexts);
  private readonly notFound = injectNotFound();

  private readonly read = rxResource({ params: () => this.number(), stream: ({ params }) => this.passports.one(params) });
  protected readonly shown = computed(() => valueOf(this.read) ?? null);
  private readonly upcoming = rxResource({
    params: () => (this.shown()?.cooperative?.onSite ? this.shown()!.cooperative!.id : null),
    stream: ({ params }) => (params ? this.departures.list({ cooperativeId: params, limit: 12 }) : of(null)),
  });
  /** With this artisan if there is one, else the first of their cooperative that still has room. */
  protected readonly next = computed(() => {
    const open = (valueOf(this.upcoming)?.items ?? []).filter((d) => d.joinable);
    return open.find((d) => d.artisan?.id === this.shown()?.artisan?.id) ?? open[0] ?? null;
  });
  protected readonly workshop = computed(() => {
    const p = this.shown();
    const d = this.next();
    if (d) return ['/departures', d.id];
    if (p?.cooperative?.onSite) return ['/cooperatives', p.cooperative.id];
    return p?.artisan?.onSite ? ['/artisans', p.artisan.id] : null;
  });
  protected readonly missing = computed(() => !!this.read.error() && ApiError.from(this.read.error()).status === 404);
  protected readonly failure = computed(() => (this.read.error() ? this.texts.of(this.read.error()) : ''));

  constructor() {
    effect(() => {
      const p = this.shown();
      if (p) {
        this.seo.clearJsonLd();
        this.seo.apply({
          title: `${p.name} | MarocSphere`,
          description: p.facts.map((f) => f.value).join(' · ').slice(0, 160),
          path: `/passport/${p.number}`,
          image: p.coverUrl ?? undefined,
        });
      }
      if (this.missing()) this.notFound();
    });
  }
}
