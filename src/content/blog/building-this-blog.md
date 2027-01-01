---
title: "用 Astro 7 重新搭建这个博客"
description: "从零把这个博客改成深色玻璃拟态风格，并加上标签、搜索、目录、数学公式和评论，记录其中真实的取舍。"
pubDate: 2026-12-18
category: "Technology"
tags: ["Astro", "Web", "Writing"]
cover: "/images/cover-astro.webp"
series: "技术手记"
---

这个博客最初只是一个最简的 Astro 模板。后来我一点点把它改成了现在这个样子：深色玻璃拟态的外观、站内搜索、标签系统、文章目录、数学公式和代码块增强。这篇文章记录它现在的结构，以及过程中遇到的几个真实问题。

## 技术栈与整体结构

整个站点是纯静态的，没有服务端：

| 部分 | 选择 |
| ---- | ---- |
| 框架 | Astro 7（Content Layer + 静态输出） |
| 内容 | `src/content/blog/` 下的 Markdown 文件 |
| 样式 | 一份 `global.css`，用 CSS 变量控制主题 |
| 部署 | Cloudflare Workers Static Assets |
| 域名 | 自己的域名 + Cloudflare 托管 DNS |

文章列表、RSS 和 sitemap 都在构建时生成，访问者拿到的是纯 HTML 和少量内联脚本，所以加载很快。

## 写作系统里我做的几件事

### 数学公式

Astro 7 默认使用新的 Sätteri Markdown 处理器，但 KaTeX 依赖的是 remark/rehype 管线，所以需要在 `astro.config.mjs` 里显式切回去：

```js
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

export default defineConfig({
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [rehypeKatex],
    }),
  },
});
```

这样行内公式 $E = mc^2$ 和独立公式都能正常渲染，例如高斯积分：

$$
\int_{-\infty}^{\infty} e^{-x^2}\,dx = \sqrt{\pi}
$$

### 代码块

代码块加了行号和一键复制按钮。行号是用 CSS 计数器实现的，不会污染复制出来的文本：

```css
.prose pre code { counter-reset: line; }
.prose pre code .line::before {
  counter-increment: line;
  content: counter(line);
  user-select: none;
}
```

### 标签、搜索与目录

- 每篇文章可以在 frontmatter 里写 `tags`，构建时会自动生成对应的标签页。
- 搜索用的是构建时生成的 `search-index.json`，在浏览器里做简单的分词匹配，不需要任何后端服务。
- 目录直接从 Astro 渲染结果里的 `headings` 生成，只显示二级和三级标题。

## 部署时踩过的坑

最麻烦的一次是 Cloudflare 构建失败，提示锁文件里缺少 Linux musl 平台的 `sharp` 二进制包。原因是之前手工改过 `package-lock.json`。解决办法是用和云端一致的 npm 版本重新生成锁文件：

```bash
npx -y npm@10.9.2 install
```

之后每次构建都顺利了。这件事让我记住：锁文件最好交给工具生成，不要手改。

## 接下来

这个博客还会继续慢慢改。比如把评论系统接上、给每篇文章补上更合适的封面，以及把更多读书笔记搬进来。

如果你也在搭自己的博客，希望这些记录能帮你少走一点弯路。
