import type { SiteIndex } from './types.ts';

/** The pages search engines should know about. Searches are left out. */
export function sitemapPaths({ letters, books }: Pick<SiteIndex, 'letters' | 'books'>): string[] {
  return [
    '/',
    '/om',
    '/boker',
    ...letters.map((letter) => `/bokstav/${encodeURIComponent(letter)}`),
    ...books.map(({ id }) => `/bok/${id}`),
  ];
}

/** Neither addresses nor ids can hold characters that need escaping in XML. */
export function sitemapXml(index: Pick<SiteIndex, 'site' | 'letters' | 'books'>): string {
  const urls = sitemapPaths(index).map((path) => `  <url><loc>${index.site.siteUrl}${path}</loc></url>`);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}

export const robotsTxt = (siteUrl: string) =>
  `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
