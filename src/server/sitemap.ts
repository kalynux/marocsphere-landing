/** One page of `GET /api/public/sitemap/{type}` (docs/client/sitemap.md). */
export interface SitemapPage {
  data: { id: string; updatedAt: string }[];
  meta: { pages: number };
}

/** The API's kinds, and where the site shows each. */
const KINDS = { PRODUCT: 'products', EXPERIENCE: 'experiences', ARTISAN: 'artisans', GUIDE: 'guides', LANDMARK: 'landmarks', COOPERATIVE: 'cooperatives' } as const;
export type SitemapKind = keyof typeof KINDS;

/** What one file may hold (sitemaps.org). */
const MAX_PER_FILE = 50_000;
/** A page that was hidden is gone from the sitemap within the hour. */
const FRESH_MS = 50 * 60_000;
const RETRY_MS = 60_000;

interface Address {
  path: string;
  updatedAt?: string;
}

/**
 * `sitemap.xml`, written from the API's lists. It is kept 50 minutes. When the API fails, the last complete
 * one is served and the next try waits a minute: a sitemap with one kind missing would read as pages removed.
 */
export class Sitemap {
  /** By file name; empty until the API answered once. */
  private files = new Map<string, string>();
  private writtenAt = 0;
  private triedAt = 0;
  private writing: Promise<void> | null = null;

  constructor(
    private readonly site: string,
    /** The pages that are not in the database. */
    private readonly fixed: string[],
    private readonly read: (kind: SitemapKind, page: number) => Promise<SitemapPage>,
    /** The address of each interest group; `null` while the community is off. */
    private readonly groups: () => Promise<string[] | null>,
    private readonly now: () => number = Date.now,
  ) {}

  /** `ready` is false when there is none to serve yet; an unknown name has no `body`. */
  async file(name: string): Promise<{ ready: boolean; body?: string }> {
    if (this.now() - this.writtenAt >= FRESH_MS && (this.writing || this.now() - this.triedAt >= RETRY_MS)) {
      this.writing ??= this.write().finally(() => (this.writing = null));
      await this.writing;
    }
    return { ready: this.files.size > 0, body: this.files.get(name) };
  }

  private async write(): Promise<void> {
    this.triedAt = this.now();
    try {
      const addresses: Address[] = this.fixed.map((path) => ({ path }));
      for (const kind of Object.keys(KINDS) as SitemapKind[]) addresses.push(...(await this.all(kind)));
      const groups = await this.groups();
      // Never the posts: their pages are not indexed (docs/client/community.md).
      if (groups) addresses.push(...['/community', '/community/groups', ...groups.map((slug) => `/community/groups/${slug}`)].map((path) => ({ path })));
      this.files = this.render(addresses);
      this.writtenAt = this.now();
    } catch (error) {
      console.warn('The sitemap could not be read from the API', error instanceof Error ? error.message : '');
    }
  }

  private async all(kind: SitemapKind): Promise<Address[]> {
    // A change while the pages are read can show an item twice.
    const found = new Map<string, Address>();
    for (let page = 1, pages = 1; page <= pages; page++) {
      const answer = await this.read(kind, page);
      pages = answer.meta.pages;
      for (const { id, updatedAt } of answer.data) found.set(id, { path: `/${KINDS[kind]}/${id}`, updatedAt });
    }
    return [...found.values()];
  }

  private render(addresses: Address[]): Map<string, string> {
    const parts: string[] = [];
    for (let i = 0; i < addresses.length; i += MAX_PER_FILE) {
      const urls = addresses.slice(i, i + MAX_PER_FILE).map((a) => entry('url', this.site + a.path, a.updatedAt));
      parts.push(document('urlset', urls));
    }
    if (parts.length === 1) return new Map([['sitemap.xml', parts[0]]]);
    const names = parts.map((_, i) => `sitemap-${i + 1}.xml`);
    return new Map([['sitemap.xml', document('sitemapindex', names.map((n) => entry('sitemap', `${this.site}/${n}`)))], ...names.map((n, i): [string, string] => [n, parts[i]])]);
  }
}

const entry = (tag: string, address: string, updatedAt?: string): string =>
  `  <${tag}><loc>${escapeXml(address)}</loc>${updatedAt ? `<lastmod>${escapeXml(updatedAt)}</lastmod>` : ''}</${tag}>`;

const document = (root: string, entries: string[]): string =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<${root} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</${root}>\n`;

const escapeXml = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The interest groups; `null` when the community is off, or not there yet in an older API. */
export async function readGroups(origin: string): Promise<string[] | null> {
  const response = await fetch(`${origin}/api/public/community/groups`, { signal: AbortSignal.timeout(10_000) });
  const body = (await response.json().catch(() => null)) as { data?: { slug: string }[]; error?: { code?: string } } | null;
  if (response.status === 404 || body?.error?.code === 'COMMUNITY_DISABLED') return null;
  if (!response.ok || !Array.isArray(body?.data)) throw new Error(`groups: ${response.status}`);
  return body.data.map((group) => group.slug);
}

/** Reads one page of the API's list; anything but a complete answer is a failure. */
export async function readSitemapPage(origin: string, kind: SitemapKind, page: number): Promise<SitemapPage> {
  const response = await fetch(`${origin}/api/public/sitemap/${kind}?page=${page}&limit=1000`, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`${kind}: ${response.status}`);
  const body = (await response.json()) as Partial<SitemapPage>;
  if (!Array.isArray(body.data) || typeof body.meta?.pages !== 'number') throw new Error(`${kind}: not a list`);
  return body as SitemapPage;
}
