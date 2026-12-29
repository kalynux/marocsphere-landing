#!/usr/bin/env node
/**
 * Generates the SEO/GEO static files from the ACTUAL content of MarocSphere:
 *   public/sitemap.xml  (+ public/sitemap.xsl)
 *   public/llms.txt
 *   public/llms-full.txt
 *
 * It transpiles the real article source (article-content.ts) and walks the
 * resulting data, so nothing is invented: every URL, title, description and
 * section comes from the shipped editorial content.
 *
 * Usage:  node scripts/generate-seo.mjs
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import ts from 'typescript';

const require = createRequire(import.meta.url);

const __dirname = dirname(fileURLToPath(import.meta.url));
const SRC_DIR = join(__dirname, '../src/app/features/blog');
const PUBLIC_DIR = join(__dirname, '../public');
const TMP_DIR = join(__dirname, '../.seo-build');
const ORIGIN = 'https://www.marocsphere.com';

const asUrl = (path) => `${ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;

/**
 * Load ARTICLES by transpiling the real sources to CommonJS in a temp folder.
 */
function loadArticles() {
  rmSync(TMP_DIR, { recursive: true, force: true });
  mkdirSync(TMP_DIR, { recursive: true });

  const files = ['article-blocks.ts', 'article-content.ts'];
  const options = { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 };

  for (const file of files) {
    const src = readFileSync(join(SRC_DIR, file), 'utf8');
    const out = ts.transpileModule(src, { compilerOptions: options }).outputText;
    writeFileSync(join(TMP_DIR, file.replace(/\.ts$/, '.js')), out);
  }

  const { ARTICLES } = require(join(TMP_DIR, 'article-content.js'));
  return ARTICLES;
}

const articles = loadArticles();

// ---------------------------------------------------------------------------
// 1) sitemap.xml + sitemap.xsl
// ---------------------------------------------------------------------------
const now = new Date().toISOString().slice(0, 10);

const urlEntries = [
  { loc: asUrl('/'), changefreq: 'weekly', priority: '1.0' },
  // Server-rendered from the API; products, artisans, guides and experiences are linked from it.
  { loc: asUrl('/marketplace'), changefreq: 'daily', priority: '0.9' },
  { loc: asUrl('/organised-trips'), changefreq: 'monthly', priority: '0.7' },
  ...articles.map((a) => ({
    loc: asUrl(`/blogs/${a.slug}`),
    lastmod: now,
    changefreq: 'monthly',
    priority: '0.8',
  })),
];

const urlXml = urlEntries
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    ${u.lastmod ? `    <lastmod>${u.lastmod}</lastmod>\n` : ''}    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`,
  )
  .join('\n');

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlXml}
</urlset>
`;
writeFileSync(join(PUBLIC_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
console.log(`sitemap.xml → ${urlEntries.length} URLs`);

const xsl = `<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="2.0"
  xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
  xmlns:s="http://www.sitemaps.org/schemas/sitemap/0.9">
  <xsl:output method="html" encoding="UTF-8" indent="yes"/>
  <xsl:template match="/">
    <html>
      <head>
        <title>Sitemap : MarocSphere</title>
        <meta charset="UTF-8"/>
        <style>
          body { font-family: system-ui, sans-serif; max-width: 760px; margin: 40px auto; padding: 0 16px; color: #222; }
          h1 { color: #B63739; }
          ul { list-style: none; padding: 0; }
          li { padding: 8px 0; border-bottom: 1px solid #eee; }
          a { color: #1a73e8; text-decoration: none; word-break: break-all; }
          small { color: #666; }
        </style>
      </head>
      <body>
        <h1>Sitemap MarocSphere</h1>
        <p>${urlEntries.length} pages publiques indexables.</p>
        <ul>
          <xsl:for-each select="s:urlset/s:url">
            <li><a href="{s:loc}"><xsl:value-of select="s:loc"/></a>
              <small> : priorité <xsl:value-of select="s:priority"/></small></li>
          </xsl:for-each>
        </ul>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
`;
writeFileSync(join(PUBLIC_DIR, 'sitemap.xsl'), xsl, 'utf8');

// ---------------------------------------------------------------------------
// 2) llms.txt
// ---------------------------------------------------------------------------
const llmsIntro = `# MarocSphere

> MarocSphere est la plateforme marocaine dédiée aux guides certifiés, artisans, expériences authentiques, hébergements (hôtels & riads) et circuits personnalisés. Elle connecte les voyageurs aux acteurs locaux du Maroc.
>
> Pages principales (contenu public et indexable).

Langue principale : fr

## Pages principales

- [Accueil : MarocSphere](https://www.marocsphere.com/) : présentation de la plateforme, expériences phares, artisanat, guides, témoignages et blog.
- [Marketplace](https://www.marocsphere.com/marketplace) : expériences, guides locaux et créations d'artisans, à réserver ou à commander.

## Guide de voyage (articles publics)

${urlEntries
  .filter((u) => u.loc.includes('/blogs/'))
  .map((u) => {
    const a = articles.find((x) => asUrl(`/blogs/${x.slug}`) === u.loc);
    return `- [${a ? a.title : u.loc}](${u.loc})`;
  })
  .join('\n')}
`;

writeFileSync(join(PUBLIC_DIR, 'llms.txt'), llmsIntro.trim() + '\n', 'utf8');
console.log('llms.txt written');

// ---------------------------------------------------------------------------
// 3) llms-full.txt : full crawlable text (real content, no invented facts)
// ---------------------------------------------------------------------------
const t = (text) => (text || '').replace(/[«»""]/g, '"');

function fullText() {
  const lines = [];
  lines.push('# MarocSphere : Contenu complet (llms-full.txt)');
  lines.push('');
  lines.push('> Ce document contient le contenu public réel de MarocSphere :');
  lines.push('> présentation de la plateforme et intégralité des articles de voyage du Journal MarocSphere.');
  lines.push('');
  lines.push('## Accueil : MarocSphere');
  lines.push('');
  lines.push(asUrl('/'));
  lines.push('');
  lines.push('MarocSphere est la plateforme marocaine qui relie les voyageurs aux guides certifiés, artisans, expériences authentiques, hôtels, riads et circuits personnalisés du Maroc. Elle propose :');
  lines.push('');
  lines.push('- Circuits et itinéraires personnalisables (Marrakech, Fès, désert du Sahara, Atlas, villes impériales…)');
  lines.push('- Guides locaux certifiés et multilingues');
  lines.push('- Artisanat marocain et produits artisanaux traçables (céramique de Fès, bois de thuya d’Essaouira, marqueterie, cuir, métal)');
  lines.push('- Expériences authentiques (ateliers, rencontres, gastronomie, patrimoine)');
  lines.push('- Réservations d’hôtels, riads et expériences');
  lines.push('- Assistant IA de planification de voyage');
  lines.push('');
  lines.push('Contact : hello@marocsphere.com');
  lines.push('');

  for (const a of articles) {
    lines.push(`## ${t(a.title)}`);
    lines.push('');
    lines.push(`- URL : ${asUrl(`/blogs/${a.slug}`)}`);
    lines.push(`- Catégorie : ${t(a.category)}`);
    lines.push(`- Langue : ${a.language || 'fr'}`);
    lines.push(`- Auteur : ${t(a.author || 'MarocSphere')}`);
    lines.push('');
    lines.push(t(a.description));
    lines.push('');
    if (a.intro) {
      for (const b of a.intro) {
        if (b.kind === 'paragraph') lines.push(t(b.text));
      }
      lines.push('');
    }
    if (a.sections) {
      for (const s of a.sections) {
        lines.push(`### ${t(s.title)}`);
        lines.push('');
        for (const b of s.blocks) {
          switch (b.kind) {
            case 'paragraph':
            case 'quote':
            case 'subheading':
            case 'highlight':
              lines.push(t(b.text));
              break;
            case 'imageText':
              for (const p of b.paragraphs || []) lines.push(t(p));
              break;
            default:
              break;
          }
          lines.push('');
        }
      }
    }
    if (a.closing) {
      lines.push('### Conclusion');
      lines.push('');
      for (const b of a.closing) {
        if (b.kind === 'paragraph') lines.push(t(b.text));
      }
      lines.push('');
    }
  }
  return lines.join('\n');
}

writeFileSync(join(PUBLIC_DIR, 'llms-full.txt'), fullText(), 'utf8');
const wordCount = fullText().split(/\s+/).filter(Boolean).length;
console.log(`llms-full.txt written (${articles.length} articles, ~${wordCount} mots)`);

// cleanup
rmSync(TMP_DIR, { recursive: true, force: true });