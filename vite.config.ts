import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import site from './data/site.json' with { type: 'json' };
import packageJson from './package.json' with { type: 'json' };
import { robotsTxt, sitemapXml } from './shared/sitemap.ts';
import type { SiteIndex } from './shared/types.ts';
import { DESCRIPTION } from './src/text.ts';

/** Fills in index.html, which link previews read without running any scripts. */
const pageHead: Plugin = {
  name: 'page-head',
  transformIndexHtml: (html) =>
    html
      .replaceAll('%SITE_NAME%', site.siteName)
      .replaceAll('%SITE_URL%', site.siteUrl)
      .replaceAll('%DESCRIPTION%', DESCRIPTION),
};

/** Writes sitemap.xml and robots.txt from the data that build-data has just checked. */
const searchEngineFiles: Plugin = {
  name: 'search-engine-files',
  generateBundle() {
    const index: SiteIndex = JSON.parse(readFileSync('public/generated/index.json', 'utf8'));
    this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml(index) });
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsTxt(index.site.siteUrl) });
  },
};

/** Every push builds the site, so this is also the day the data was last changed. */
const updated = new Date().toLocaleDateString('nb', { dateStyle: 'long', timeZone: 'Europe/Oslo' });

export default defineConfig({
  plugins: [react(), pageHead, searchEngineFiles],
  define: { __VERSION__: JSON.stringify(packageJson.version), __UPDATED__: JSON.stringify(updated) },
});
