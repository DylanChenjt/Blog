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
export const DEFAULT_THEME: 'auto' | 'light' | 'dark' = 'light';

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
  "quote": "Hello World",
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

