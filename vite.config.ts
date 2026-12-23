import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import site from './data/site.json' with { type: 'json' };

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'site-name',
      transformIndexHtml: (html) => html.replace('%SITE_NAME%', site.siteName),
    },
  ],
});
