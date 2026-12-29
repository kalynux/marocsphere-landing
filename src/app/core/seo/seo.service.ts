import { Injectable, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Meta, Title } from '@angular/platform-browser';
import { environment } from '@env/environment';

/** Canonical origin of the public website (environment.siteUrl). */
export const SITE_ORIGIN = environment.siteUrl;

export const SITE_NAME = 'MarocSphere';

export const DEFAULT_IMAGE = `${SITE_ORIGIN}/pics/LOGOPRINCIPALE.png`;

export interface SeoConfig {
  title: string;
  description: string;
  path?: string;
  image?: string;
  /** Of `image`, in pixels: a shared link then shows it at once. */
  imageSize?: { width: number; height: number };
  type?: string;
  noindex?: boolean;
  /** Additional JSON-LD graphs to inject. */
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

/**
 * Central place to build SEO / social / structured-data metadata.
 * Works on both the server (SSR) and the browser so crawlers see the
 * finished <head> without executing JavaScript.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly titleService = inject(Title);
  private readonly meta = inject(Meta);
  private readonly doc = inject(DOCUMENT);

  private static jsonLdCounter = 0;

  /** Sets title + standard meta + canonical + OG/Twitter + robots + JSON-LD. */
  apply(config: SeoConfig): void {
    const url = this.absoluteUrl(config.path ?? '');
    const image = config.image ? this.asAbsolute(config.image) : DEFAULT_IMAGE;

    this.titleService.setTitle(config.title);
    this.meta.updateTag({ name: 'description', content: config.description });
    this.meta.updateTag({ name: 'robots', content: config.noindex ? 'noindex, nofollow' : 'index, follow' });
    this.meta.updateTag({ name: 'author', content: SITE_NAME });

    // Canonical + alternate (default language is French; the site renders the
    // same page for every UI language, so only fr + x-default are truthful).
    this.removeLink('rel', 'canonical');
    this.addLink({ rel: 'canonical', href: url });
    this.removeHreflang();
    this.addLink({ rel: 'alternate', hreflang: 'fr', href: url });
    this.addLink({ rel: 'alternate', hreflang: 'x-default', href: url });

    // Open Graph
    this.meta.updateTag({ property: 'og:type', content: config.type ?? 'website' });
    this.meta.updateTag({ property: 'og:site_name', content: SITE_NAME });
    this.meta.updateTag({ property: 'og:title', content: config.title });
    this.meta.updateTag({ property: 'og:description', content: config.description });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ property: 'og:image', content: image });
    for (const side of ['width', 'height'] as const) {
      const size = config.image ? config.imageSize?.[side] : undefined;
      if (size) this.meta.updateTag({ property: `og:image:${side}`, content: String(size) });
      else this.meta.removeTag(`property="og:image:${side}"`);
    }
    this.meta.updateTag({ property: 'og:locale', content: 'fr_FR' });

    // Twitter / X cards
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.meta.updateTag({ name: 'twitter:site', content: '@marocsphere' });
    this.meta.updateTag({ name: 'twitter:title', content: config.title });
    this.meta.updateTag({ name: 'twitter:description', content: config.description });
    this.meta.updateTag({ name: 'twitter:image', content: image });

    this.meta.updateTag({ name: 'theme-color', content: '#B63739' });

    this.injectJsonLd(config.jsonLd);
  }

  /** Adds one or more JSON-LD <script type="application/ld+json"> blocks. */
  injectJsonLd(
    jsonLd: Record<string, unknown> | Record<string, unknown>[] | undefined,
  ): void {
    if (!jsonLd) return;
    const blocks = Array.isArray(jsonLd) ? jsonLd : [jsonLd];
    for (const block of blocks) {
      const id = `seo-jsonld-${SeoService.jsonLdCounter++}`;
      const script = this.doc.createElement('script');
      script.type = 'application/ld+json';
      script.id = id;
      script.text = JSON.stringify(block);
      this.doc.head.appendChild(script);
    }
  }

  /** Removes JSON-LD injected on a previous navigation to avoid duplicate nodes. */
  clearJsonLd(): void {
    this.doc
      .querySelectorAll('script[id^="seo-jsonld-"]')
      .forEach((node) => node.remove());
  }

  setNoindex(): void {
    this.apply({
      title: this.titleService.getTitle(),
      description: 'Espace membre MarocSphere',
      noindex: true,
      path: '',
    });
  }

  private absoluteUrl(path: string): string {
    if (/^https?:\/\//.test(path)) return path;
    const clean = path.startsWith('/') ? path : `/${path}`;
    return `${SITE_ORIGIN}${clean}`;
  }

  private asAbsolute(url: string): string {
    if (/^(https?:)?\/\//.test(url)) {
      return url.startsWith('//') ? `https:${url}` : url;
    }
    return this.absoluteUrl(url);
  }

  private addLink(attrs: Record<string, string>): void {
    const link = this.doc.createElement('link');
    for (const [key, value] of Object.entries(attrs)) {
      link.setAttribute(key, value);
    }
    this.doc.head.appendChild(link);
  }

  private removeLink(attr: string, value: string): void {
    this.doc.head.querySelectorAll(`link[${attr}=${JSON.stringify(value)}]`).forEach(
      (node) => node.remove(),
    );
  }

  private removeHreflang(): void {
    this.doc.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach(
      (node) => node.remove(),
    );
  }
}