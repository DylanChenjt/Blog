// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { SITE_URL } from './src/consts.ts';

// https://astro.build/config
export default defineConfig({
  // `site` is the public origin of the finished site. It must be set for
  // canonical URLs, the RSS feed and the sitemap to work correctly.
  site: SITE_URL,
  integrations: [sitemap()],
});
