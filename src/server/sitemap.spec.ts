import { Sitemap, SitemapKind, SitemapPage } from './sitemap';

const SITE = 'https://www.example.test';
const empty: SitemapPage = { data: [], meta: { pages: 1 } };
const item = (id: string) => ({ id, updatedAt: '2026-12-28T17:31:44.595Z' });

describe('sitemap', () => {
  let time = 10_000_000;
  let answer: (kind: SitemapKind, page: number) => Promise<SitemapPage>;
  const make = () => new Sitemap(SITE, ['/', '/marketplace'], (k, p) => answer(k, p), () => time);

  beforeEach(() => vi.spyOn(console, 'warn').mockImplementation(() => undefined));
  afterEach(() => vi.restoreAllMocks());

  it('writes the fixed pages and every page of each kind, an item once', async () => {
    answer = (kind, page) =>
      Promise.resolve(kind === 'PRODUCT' ? { data: page === 1 ? [item('a'), item('b')] : [item('b'), item('c')], meta: { pages: 2 } } : kind === 'LANDMARK' ? { data: [item('l')], meta: { pages: 1 } } : empty);
    const { ready, body } = await make().file('sitemap.xml');
    expect(ready).toBe(true);
    expect([...body!.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].slice(SITE.length))).toEqual(['/', '/marketplace', '/products/a', '/products/b', '/products/c', '/landmarks/l']);
    expect(body).toContain('/products/a</loc><lastmod>2026-12-28T17:31:44.595Z</lastmod>');
  });

  it('keeps it 50 minutes, then serves the last complete one while the API fails', async () => {
    let ids = ['a'];
    let down = false;
    let calls = 0;
    answer = (kind) => {
      calls++;
      if (down && kind === 'GUIDE') return Promise.reject(new Error('down'));
      return Promise.resolve(kind === 'PRODUCT' ? { data: ids.map(item), meta: { pages: 1 } } : empty);
    };
    const sitemap = make();
    await sitemap.file('sitemap.xml');
    ids = ['b'];
    time += 49 * 60_000;
    expect((await sitemap.file('sitemap.xml')).body).toContain('/products/a');
    expect(calls).toBe(5);
    time += 60_000;
    down = true;
    expect((await sitemap.file('sitemap.xml')).body).toContain('/products/a');
    const tried = calls;
    await sitemap.file('sitemap.xml');
    expect(calls).toBe(tried);
    down = false;
    time += 60_000;
    expect((await sitemap.file('sitemap.xml')).body).toContain('/products/b');
  });

  it('has nothing to serve before the API answered once', async () => {
    answer = () => Promise.reject(new Error('down'));
    expect(await make().file('sitemap.xml')).toEqual({ ready: false, body: undefined });
  });

  it('becomes an index past 50 000 addresses', async () => {
    answer = (kind) => Promise.resolve(kind === 'PRODUCT' ? { data: Array.from({ length: 50_000 }, (_, i) => item(String(i))), meta: { pages: 1 } } : empty);
    const sitemap = make();
    expect((await sitemap.file('sitemap.xml')).body).toContain(`<sitemap><loc>${SITE}/sitemap-2.xml</loc></sitemap>`);
    expect((await sitemap.file('sitemap-2.xml')).body!.match(/<url>/g)).toHaveLength(2);
    expect((await sitemap.file('sitemap-3.xml')).body).toBeUndefined();
  });
});
