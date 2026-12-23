import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  ElementRef,
  OnDestroy,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  signal,
  viewChildren,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ArticleContent, HIGHLIGHT_LABELS } from './article-blocks';
import { ARTICLES, findArticle } from './article-content';
import { SITE_ORIGIN, SeoService } from '@core/seo/seo.service';
import { injectNotFound } from '@core/seo/not-found';

interface TocItem {
  id: string;
  title: string;
  num: string;
}

/** A renderable chunk of the article: the intro plus every titled section. */
interface BodySection {
  id: string;
  title: string;
  blocks: ArticleContent['intro'];
}

interface RelatedCard {
  slug: string;
  title: string;
  category: string;
  image: string;
  minutes: number;
}

const WORDS_PER_MINUTE = 180;

@Component({
  selector: 'app-blog-article-page',
  imports: [RouterLink],
  templateUrl: './blog-article-page.html',
  styleUrls: ['./blog-article-page.css'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: {
    '(window:scroll)': 'onWindowScroll()',
  },
})
export class BlogArticlePage implements OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly route = inject(ActivatedRoute);
  private readonly seo = inject(SeoService);
  private readonly notFound = injectNotFound();

  private readonly isBrowser = isPlatformBrowser(this.platformId);
  private revealObserver?: IntersectionObserver;
  private copyResetTimer?: ReturnType<typeof setTimeout>;

  /** All rendered section elements, in DOM order. */
  private readonly sectionRefs = viewChildren<ElementRef<HTMLElement>>('sectionEl');
  /** All reveal-animated block wrappers, in DOM order. */
  private readonly revealRefs = viewChildren<ElementRef<HTMLElement>>('revealEl');

  readonly article = signal<ArticleContent | null>(null);
  readonly ready = signal(false);
  readonly activeSectionId = signal('');
  readonly progress = signal(0);
  readonly tocOpen = signal(false);
  readonly copied = signal(false);

  constructor() {
    this.route.url.subscribe((segments) => {
      const slug = segments[1]?.path ?? '';
      this.article.set(findArticle(slug) ?? null);
      this.activeSectionId.set('');
      this.progress.set(0);
      this.tocOpen.set(false);

      const article = this.article();
      if (article) {
        const url = `${SITE_ORIGIN}/blogs/${article.slug}`;
        this.seo.apply({
          title: article.title,
          description: article.description,
          path: `/blogs/${article.slug}`,
          image: article.heroImage,
          type: 'article',
        });
        this.seo.injectJsonLd([
          {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: article.title,
            description: article.description,
            // Schema.org wants an absolute URL; the articles' images are paths on this site.
            image: article.heroImage.startsWith('/') ? SITE_ORIGIN + article.heroImage : article.heroImage,
            inLanguage: article.language === 'en' ? 'en' : 'fr',
            publisher: {
              '@type': 'Organization',
              name: 'MarocSphere',
              logo: { '@type': 'ImageObject', url: `${SITE_ORIGIN}/pics/LOGOPRINCIPALE.png` },
            },
            mainEntityOfPage: url,
            ...(article.author ? { author: { '@type': 'Person', name: article.author } } : {}),
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Accueil', item: SITE_ORIGIN },
              {
                '@type': 'ListItem',
                position: 2,
                name: article.title,
                item: url,
              },
            ],
          },
        ]);
      } else {
        this.seo.apply({
          title: 'Article introuvable | MarocSphere',
          description: 'L’article recherché n’existe pas ou a été déplacé.',
          path: '/',
          type: 'website',
        });
        this.seo.setNoindex();
        this.seo.clearJsonLd();
        this.notFound();
      }

      if (this.isBrowser) {
        // Wait for the new article's DOM to be rendered before measuring it.
        setTimeout(() => this.afterArticleRendered());
      }
    });

    // Re-run reveal observation whenever the rendered content changes.
    effect(() => {
      const refs = this.revealRefs();
      const article = this.article();
      if (this.isBrowser && article && refs.length > 0) {
        this.observeReveals(refs);
      }
    });
  }

  // ── Derived state ────────────────────────────────────────────

  readonly tocItems = computed<TocItem[]>(() =>
    (this.article()?.sections ?? []).map((section, index) => ({
      id: section.id,
      title: section.title,
      num: String(index + 1).padStart(2, '0'),
    })),
  );

  /** Intro (untitled) followed by the numbered sections. */
  readonly bodySections = computed<BodySection[]>(() => {
    const article = this.article();
    if (!article) return [];
    return [
      { id: '', title: '', blocks: article.intro },
      ...article.sections.map((s) => ({ id: s.id, title: s.title, blocks: s.blocks })),
    ];
  });

  readonly readingMinutes = computed(() => {
    const article = this.article();
    if (!article) return 0;
    const words = this.countWords(article);
    return Math.max(3, Math.round(words / WORDS_PER_MINUTE));
  });

  readonly related = computed<RelatedCard[]>(() => {
    const current = this.article();
    if (!current) return [];
    const others = ARTICLES.filter((a) => a.slug !== current.slug);
    const sameCategory = others.filter((a) => a.category === current.category);
    const rest = others.filter((a) => a.category !== current.category);
    return [...sameCategory, ...rest].slice(0, 3).map((a) => ({
      slug: a.slug,
      title: a.title,
      category: a.category,
      image: a.heroImage,
      minutes: Math.max(3, Math.round(this.countWords(a) / WORDS_PER_MINUTE)),
    }));
  });

  readonly labels = computed(() => {
    const fr = this.article()?.language !== 'en';
    return {
      toc: fr ? 'Sur cette page' : 'On this page',
      readingTime: fr ? 'min de lecture' : 'min read',
      endEyebrow: fr ? 'Fin de l’article' : 'End of article',
      exploreEyebrow: fr ? 'Explorez davantage d’histoires' : 'Explore more stories',
      exploreTitle: fr ? 'Poursuivez votre lecture' : 'Keep reading',
      readMore: fr ? 'Lire l’article' : 'Read article',
      share: fr ? 'Partager cet article' : 'Share this article',
      copied: fr ? 'Lien copié' : 'Link copied',
      back: fr ? 'Journal MarocSphere' : 'MarocSphere Journal',
      top: fr ? 'Haut de page' : 'Back to top',
      notFoundTitle: fr ? 'Article introuvable' : 'Article not found',
      notFoundText: fr
        ? 'L’histoire que vous cherchez n’existe pas ou a été déplacée.'
        : 'The story you are looking for does not exist or has moved.',
      backHome: fr ? 'Retour à l’accueil' : 'Back home',
      source: fr ? 'Source' : 'Source',
      category: fr ? 'Catégorie' : 'Category',
      highlights: HIGHLIGHT_LABELS[this.article()?.language ?? 'fr'],
    };
  });

  // ── Public template API ─────────────────────────────────────

  goTo(id: string): void {
    if (!this.isBrowser) return;
    const target = this.sectionRefs().find((ref) => ref.nativeElement.id === id);
    if (target) {
      target.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      this.activeSectionId.set(id);
    }
    this.tocOpen.set(false);
  }

  scrollTop(): void {
    if (this.isBrowser) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  toggleToc(): void {
    this.tocOpen.update((open) => !open);
  }

  async copyLink(): Promise<void> {
    if (!this.isBrowser) return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      this.copied.set(true);
      if (this.copyResetTimer) clearTimeout(this.copyResetTimer);
      this.copyResetTimer = setTimeout(() => this.copied.set(false), 2000);
    } catch {
      // Clipboard unavailable : silently ignore.
    }
  }

  async share(): Promise<void> {
    if (!this.isBrowser) return;
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: this.article()?.title, url });
      } catch {
        // Share dismissed : nothing to do.
      }
    } else {
      this.copyLink();
    }
  }

  onWindowScroll(): void {
    if (!this.isBrowser || !this.article()) return;

    const scrollY = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    this.progress.set(max > 0 ? Math.min(100, (scrollY / max) * 100) : 0);

    const threshold = scrollY + 200;
    let current = '';
    for (const ref of this.sectionRefs()) {
      const el = ref.nativeElement;
      if (el.id && el.offsetTop <= threshold) {
        current = el.id;
      } else if (!el.id) {
        continue;
      } else {
        break;
      }
    }
    this.activeSectionId.set(current);
  }

  ngOnDestroy(): void {
    this.revealObserver?.disconnect();
    if (this.copyResetTimer) clearTimeout(this.copyResetTimer);
    this.seo.clearJsonLd();
  }

  // ── Internals ────────────────────────────────────────────────

  private afterArticleRendered(): void {
    this.ready.set(true);
    this.onWindowScroll();
  }

  private observeReveals(refs: ReadonlyArray<ElementRef<HTMLElement>>): void {
    this.revealObserver?.disconnect();
    this.revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            this.revealObserver?.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -6% 0px' },
    );
    for (const ref of refs) {
      ref.nativeElement.classList.remove('is-visible');
      this.revealObserver.observe(ref.nativeElement);
    }
  }

  private countWords(article: ArticleContent): number {
    let words = 0;
    const add = (text: string) => {
      words += text.split(/\s+/).filter(Boolean).length;
    };
    add(article.description);
    for (const block of article.intro) {
      if (block.kind === 'paragraph') add(block.text);
    }
    for (const section of article.sections) {
      add(section.title);
      for (const block of section.blocks) {
        switch (block.kind) {
          case 'paragraph':
            add(block.text);
            break;
          case 'subheading':
            add(block.text);
            break;
          case 'imageText':
            block.paragraphs.forEach(add);
            break;
          case 'quote':
            add(block.text);
            break;
          case 'highlight':
            add(block.text);
            break;
          default:
            break;
        }
      }
    }
    article.closing.forEach(add);
    return words;
  }
}
