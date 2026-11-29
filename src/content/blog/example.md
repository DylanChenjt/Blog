---
title: "Writing With Markdown"
description: "A short tour of the writing system behind this blog."
pubDate: 2026-11-28
category: "Technology"
---

## Why Markdown?

Markdown lets me focus on words instead of buttons. A post is just a plain text
file with a small block of frontmatter at the top. Astro reads that block,
validates it, and turns the rest into a page.

To publish something new, I create a file in `src/content/blog/` and that is it.

## Text and emphasis

Regular text can be **bold**, *italic*, or `inline code`. Long links work too:
[the Astro documentation](https://docs.astro.build) is a good place to start.

## Lists

Things I want this site to hold:

- learning notes
- thoughts about science and technology
- books and ideas worth revisiting
- small projects and what I learned from them

## Code

Fenced code blocks keep snippets readable:

```js
const posts = await getCollection('blog');
const sorted = posts.sort((a, b) =>
  b.data.pubDate.valueOf() - a.data.pubDate.valueOf()
);
```

## Quotes

> A digital garden is less like a publishing pipeline and more like a place
> you keep returning to.

## Tables

| Thing | Where it lives |
| ----- | -------------- |
| Posts | `src/content/blog/` |
| Layouts | `src/layouts/` |
| Styles | `src/styles/global.css` |

## A note on language

Chinese works just as well as English — write in whichever language fits the
post. The page layout stays the same.
