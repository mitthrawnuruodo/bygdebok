import { expect, test } from 'vitest';
import { robotsTxt, sitemapXml } from '../shared/sitemap.ts';

const site = { siteName: 'Test', siteUrl: 'https://example.com', treeUrl: null, email: 'test@example.com' };

test('the sitemap has the fixed pages, the letters in use and every book', () => {
  const books = [{ id: 'test-a', title: 'Testbok A', nbUrl: 'https://www.nb.no/items/TEST-A' }];
  const xml = sitemapXml({ site, letters: ['H', 'Å'], books });
  expect([...xml.matchAll(/<loc>(.+?)<\/loc>/g)].map(([, url]) => url)).toEqual([
    'https://example.com/',
    'https://example.com/om',
    'https://example.com/boker',
    'https://example.com/bokstav/H',
    'https://example.com/bokstav/%C3%85',
    'https://example.com/bok/test-a',
  ]);
});

test('robots.txt points to the sitemap', () => {
  expect(robotsTxt('https://example.com')).toContain('Sitemap: https://example.com/sitemap.xml\n');
});
