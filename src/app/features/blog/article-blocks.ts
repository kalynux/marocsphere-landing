/**
 * Content-block model shared by the reusable BlogArticlePage template.
 * Every article is expressed as an ordered list of blocks so a single
 * component can render all current and future MarocSphere stories.
 */

export type HighlightVariant = 'tip' | 'info' | 'insight';

export type ArticleBlock =
  | { kind: 'paragraph'; text: string; lead?: boolean }
  | { kind: 'subheading'; text: string }
  | {
      kind: 'image';
      src: string;
      alt: string;
      caption?: string;
      tag?: string;
      ratio?: 'cinematic' | 'standard' | 'tall';
    }
  | {
      kind: 'imageText';
      src: string;
      alt: string;
      side?: 'start' | 'end';
      paragraphs: string[];
    }
  | {
      kind: 'imagePair';
      images: { src: string; alt: string }[];
      caption?: string;
    }
  | { kind: 'quote'; text: string; attribution?: string }
  | { kind: 'highlight'; variant: HighlightVariant; title?: string; text: string };

export interface ArticleSection {
  id: string;
  title: string;
  blocks: ArticleBlock[];
}

export interface ArticleContent {
  slug: string;
  title: string;
  category: string;
  description: string;
  heroImage: string;
  heroAlt: string;
  author: string;
  authorRole?: string;
  language: 'fr' | 'en';
  intro: ArticleBlock[];
  sections: ArticleSection[];
  closing: string[];
}

/** UI labels for highlight blocks, per content language. */
export const HIGHLIGHT_LABELS: Record<'fr' | 'en', Record<HighlightVariant, string>> = {
  fr: {
    tip: 'Conseil de voyage',
    info: 'Bon à savoir',
    insight: 'Le regard MarocSphere',
  },
  en: {
    tip: 'Travel tip',
    info: 'Good to know',
    insight: 'MarocSphere insight',
  },
};
