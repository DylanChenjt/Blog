import { getCollection, type CollectionEntry } from 'astro:content';

/** Posts sorted newest first. Drafts are hidden in production builds. */
export async function getPublishedPosts(): Promise<CollectionEntry<'blog'>[]> {
  const posts = await getCollection('blog', ({ data }) =>
    import.meta.env.PROD ? !data.draft : true,
  );
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

export function postHref(post: CollectionEntry<'blog'>): string {
  return `/blog/${post.id}/`;
}

/** Related posts: shared tags score 2, same category scores 1. Top 3. */
export function relatedPosts(
  post: CollectionEntry<'blog'>,
  posts: CollectionEntry<'blog'>[],
): CollectionEntry<'blog'>[] {
  const tags = new Set(post.data.tags.map((t) => t.toLowerCase()));
  const others = posts.filter((p) => p.id !== post.id);
  const scored = others
    .map((p) => {
      let score = 0;
      for (const t of p.data.tags) if (tags.has(t.toLowerCase())) score += 2;
      if (p.data.category === post.data.category) score += 1;
      return { p, score };
    })
    .filter((x) => x.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score || b.p.data.pubDate.valueOf() - a.p.data.pubDate.valueOf(),
    )
    .slice(0, 3)
    .map((x) => x.p);
  // Fall back to the latest posts so the section still helps when nothing matches.
  return scored.length > 0 ? scored : others.slice(0, 3);
}

/** URL-safe slug for a tag name. */
export function tagSlug(tag: string): string {
  return tag
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}-]/gu, '');
}
