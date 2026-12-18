/**
 * Change these values to make the site yours.
 * SITE_URL is used for canonical links, RSS and the sitemap.
 * Use the real URL you deploy to (Cloudflare Pages gives you a
 * `*.pages.dev` URL, or your own custom domain).
 */
export const SITE_TITLE = "Dylan's Blog";
export const SITE_DESCRIPTION =
  '记录物理、技术、文学，以及值得记住的想法。';
export const AUTHOR = 'Dylan';
export const SITE_URL = 'https://dylanchenjt.cc.cd';
export const LOCALE = 'zh-CN';

/**
 * Comments (Giscus, built on GitHub Discussions).
 * To enable:
 *   1. GitHub repo → Settings → Features → tick "Discussions".
 *   2. Visit https://giscus.app, enter `DylanChenjt/Blog`, pick a category,
 *      install the giscus app when prompted.
 *   3. Copy the generated `data-category-id` value into categoryId below.
 * While categoryId is empty the comments section is simply not rendered.
 */
export const GISCUS = {
  repo: 'DylanChenjt/Blog',
  repoId: 'R_kgDOV_4MpQ',
  category: 'Announcements',
  categoryId: '',
};
