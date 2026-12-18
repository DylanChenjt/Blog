// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { SITE_URL } from './src/consts.ts';

// https://astro.build/config
export default defineConfig({
  // `site` is the public origin of the finished site. It must be set for
  // canonical URLs, the RSS feed and the sitemap to work correctly.
  site: SITE_URL,
  integrations: [sitemap()],
  markdown: {
    // Astro 7 uses Sätteri by default. KaTeX needs the remark/rehype
    // pipeline, so we opt into it explicitly and register the math plugins.
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [rehypeKatex],
    }),
  },
});
