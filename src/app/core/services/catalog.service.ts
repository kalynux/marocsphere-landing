import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Api, Page, Query } from '../api/api';
import {
  EcoSummary,
  ExperienceCard,
  FilterChoices,
  Landmark,
  LandmarkPin,
  ProductCard,
  PublicArtisan,
  PublicExperience,
  PublicGuide,
  PublicProduct,
  PublicReview,
} from '../models/catalog';
import { CooperativeSummary } from '../models/account';
import { CooperativeCard, CooperativeSheet } from '../models/cooperative';
import { PlatformReview } from '../models/engagement';
import { SharedTrip } from '../models/itinerary';

/** Everything a visitor can browse without signing in (`/api/public`, D-25). */
@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly api = inject(Api);

  /** A trip its client shares by a link. */
  sharedTrip(token: string): Observable<SharedTrip> {
    return this.api.get(`/public/itineraries/${enc(token)}`);
  }

  products(query: Query = {}): Observable<Page<ProductCard>> {
    return this.api.page('/public/products', query);
  }

  product(id: string): Observable<PublicProduct> {
    return this.api.get(`/public/products/${enc(id)}`);
  }

  /** The choices of a list's filters. The products have none: their filters are fixed lists. */
  filterChoices(list: 'experiences' | 'guides' | 'artisans'): Observable<FilterChoices> {
    return this.api.get(`/public/${list}/filters`);
  }

  artisans(query: Query = {}): Observable<Page<PublicArtisan>> {
    return this.api.page('/public/artisans', query);
  }

  artisan(id: string): Observable<PublicArtisan> {
    return this.api.get(`/public/artisans/${enc(id)}`);
  }

  artisanProducts(id: string, query: Query = {}): Observable<Page<ProductCard>> {
    return this.api.page(`/public/artisans/${enc(id)}/products`, query);
  }

  artisanSustainability(id: string): Observable<EcoSummary> {
    return this.api.get(`/public/artisans/${enc(id)}/sustainability`);
  }

  artisanReviews(id: string, query: Query = {}): Observable<Page<PublicReview>> {
    return this.api.page(`/public/artisans/${enc(id)}/reviews`, query);
  }

  guides(query: Query = {}): Observable<Page<PublicGuide>> {
    return this.api.page('/public/guides', query);
  }

  guide(id: string): Observable<PublicGuide> {
    return this.api.get(`/public/guides/${enc(id)}`);
  }

  guideExperiences(id: string, query: Query = {}): Observable<Page<ExperienceCard>> {
    return this.api.page(`/public/guides/${enc(id)}/experiences`, query);
  }

  guideReviews(id: string, query: Query = {}): Observable<Page<PublicReview>> {
    return this.api.page(`/public/guides/${enc(id)}/reviews`, query);
  }

  experiences(query: Query = {}): Observable<Page<ExperienceCard>> {
    return this.api.page('/public/experiences', query);
  }

  experience(id: string): Observable<PublicExperience> {
    return this.api.get(`/public/experiences/${enc(id)}`);
  }

  landmarks(query: Query = {}): Observable<Page<Landmark>> {
    return this.api.page('/public/landmarks', query);
  }

  /** Every match as a marker, unpaged. */
  landmarkPins(query: Query = {}): Observable<LandmarkPin[]> {
    return this.api.get('/public/landmarks/map', query);
  }

  landmark(id: string): Observable<Landmark> {
    return this.api.get(`/public/landmarks/${enc(id)}`);
  }

  landmarkZones(): Observable<{ zone: string; count: number }[]> {
    return this.api.get('/public/landmarks/zones');
  }

  cooperatives(q: string): Observable<CooperativeSummary[]> {
    return this.api.get('/public/cooperatives/search', { q });
  }

  /** Those that have a page on the site. */
  cooperativePages(query: Query = {}): Observable<Page<CooperativeCard>> {
    return this.api.page('/public/cooperatives', query);
  }

  cooperative(id: string): Observable<CooperativeSheet> {
    return this.api.get(`/public/cooperatives/${enc(id)}`);
  }

  cooperativeProducts(id: string, query: Query = {}): Observable<Page<ProductCard>> {
    return this.api.page(`/public/cooperatives/${enc(id)}/products`, query);
  }

  /** Approved reviews of MarocSphere, for the landing page. */
  platformReviews(query: Query = {}): Observable<Page<PlatformReview>> {
    return this.api.page('/public/platform-reviews', query);
  }
}

export function enc(id: string): string {
  return encodeURIComponent(id);
}
