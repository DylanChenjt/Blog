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
export const DEFAULT_THEME: 'auto' | 'light' | 'dark' = 'auto';

export interface HomeSection {
  title: string;
  series?: string;
  category?: string;
  link?: string;
}

/** Home page sections. Posts with a matching series or category go into that section. */
/* @studio:HOME_SECTIONS-start */
export const HOME_SECTIONS = [
  {
    "title": "技术手记",
    "series": "技术手记",
    "link": "/archive"
  },
  {
    "title": "想法与复盘",
    "series": "想法与复盘",
    "link": "/archive"
  }
];
/* @studio:HOME_SECTIONS-end */

/** Home page hero copy. */
/* @studio:HERO-start */
export const HERO = {
  "quote": "把想法写下来，留在这里。",
  "heading": "记录值得记住的事",
  "description": "关于物理、技术、文学，以及慢慢想明白的一些问题。",
  "avatarAlt": "Dylan 家的猫"
};
/* @studio:HERO-end */

/** Structured self introduction shown on the home page and About page. */
/* @studio:PROFILE-start */
export const PROFILE = {
  "heading": "自我介绍",
  "caption": "PROFILE",
  "items": [
    {
      "label": "身份",
      "value": "Dylan"
    },
    {
      "label": "兴趣",
      "value": "物理 · 技术 · 文学"
    },
    {
      "label": "写作",
      "value": "笔记、读书心得与还没成熟的想法"
    },
    {
      "label": "订阅",
      "value": "RSS · GitHub"
    }
  ],
  "photo": "",
  "photoCaption": ""
};
/* @studio:PROFILE-end */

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
