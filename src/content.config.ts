import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

/**
 * Astro 7 uses the "Content Layer" API.
 *
 * A collection needs a `loader`: it tells Astro where the source files live.
 * The old `type: 'content'` form (with no loader) no longer discovers files in
 * src/content/blog, which is why the collection was reported as empty.
 *
 * `pattern` selects the files and `base` is resolved from the project root.
 * The default generated `id` is the file path without its extension, so
 * `src/content/blog/hello-world.md` becomes id "hello-world".
 */
const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    category: z.string(),
    tags: z.array(z.string()).default([]),
    cover: z.string().optional(),
    pinned: z.boolean().default(false),
    series: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };
