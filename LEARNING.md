# 初学者学习报告：这个博客是怎么构建出来的

这份报告解释本项目用到的每个核心概念。读完你应该能回答：“我新建了一个 Markdown 文件，为什么世界上的人就能看到一个网页？”

---

## 1. Astro 的运行原理：大部分工作在“构建时”完成

传统网站（例如 WordPress）在**每次有人访问**时才组装页面：服务器查数据库、套模板、返回 HTML。Astro 的做法不同。

本项目是 **SSG（Static Site Generation，静态站点生成）**：

```text
你的源文件                     构建（npm run build）            dist/
─────────────────────────────────────────────────────────────────────────
Markdown 文章  ─┐
.astro 组件    ─┼──►  Astro 读取、校验、渲染  ──►  纯 HTML 文件
global.css     ─┘                                  + CSS 文件
                                                   + RSS + sitemap
```

构建完成后，`dist/` 里的每个 `.html` 都是一个已经写好的成品页面。Cloudflare 只需要把这些文件发给访客，不需要运行 Node.js，也不需要数据库。

这就是它快、便宜、安全的原因：没有可被攻击的运行时服务器，也没有慢查询。

代价是：改了文章必须重新构建。GitHub + Cloudflare Pages 的组合把这一步自动化了。

> Astro 也支持“岛屿架构”（按需给页面注入少量 JavaScript），但这个博客完全不需要，所以默认没有向浏览器发送框架 JS。

---

## 2. `.astro` 文件的结构

一个 `.astro` 文件有三部分，顺序固定：

```astro
---
// ① frontmatter：只在服务器上运行的代码
import { getCollection } from 'astro:content';
const posts = await getCollection('blog');
---

② 模板：类似 HTML，但可以用 {} 写 JavaScript 表达式
<ul>
  {posts.map((post) => <li>{post.data.title}</li>)}
</ul>

<style>
  /* ③ 样式：默认只作用于本文件（scoped） */
  li { color: #242424; }
</style>
```

关键点：

- `---` 之间的代码在**构建时**执行，不会出现在浏览器里。
- 模板里 `{...}` 的内容是表达式；`map()` 用来循环生成列表。
- `<style>` 默认自动限定作用域，不会污染其他组件。本项目统一把样式放到 `src/styles/global.css`，所以组件里没有 `<style>`。
- `Astro.props` 是父组件传入的参数；`Astro.url` 是当前页面地址；`Astro.generator` 是 Astro 的版本标识。
- 顶级 `await` 可以直接写，不需要包在 `async` 函数里。

看本项目的 `src/pages/index.astro`：它先 `await getCollection('blog')`，再在模板里 `map()` 出文章卡片。页面本身不存放任何文章内容。

---

## 3. Content Collections：给 Markdown 加上类型和校验

如果直接把 `.md` 放在 `pages/` 里，Astro 也能生成页面，但你无法统一校验格式，也拿不到类型提示。**Content Collections（内容集合）** 解决的就是这个问题。

它由三个文件协作完成：

**① `src/content.config.ts` — 定义“什么是一篇文章”**

```ts
import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    category: z.string(),
  }),
});

export const collections = { blog };
```

- `loader` 告诉 Astro 去哪里找文件。Astro 7 使用 **Content Layer API**，必须显式指定 loader。原来只写 `type: 'content'` 而没有 loader，集合就是空的——这正是你遇到 404 的原因。
- `schema` 用 Zod 描述 frontmatter 的形状。缺字段、类型不对，构建会失败并给出明确位置。
- `z.coerce.date()` 会把 `2026-11-29` 这样的文本转换成真正的 `Date` 对象。

**② `src/content/blog/*.md` — 内容本身**

Frontmatter（`---` 之间）是数据，下面是正文。

**③ `.astro/content.d.ts` — 自动生成**

运行 `npm run dev` 或 `npm run build` 时，Astro 会生成类型声明。于是 `CollectionEntry<'blog'>` 知道 `post.data.title` 一定是 `string`，编辑器能自动补全，`astro check` 能提前发现错误。这个文件在 `.gitignore` 里，不需要提交。

读取文章时用：

```ts
const posts = await getCollection('blog');
```

渲染正文时用：

```ts
const { Content } = await render(post);
```

然后在模板里写 `<Content />`。

**id 是什么？** 默认等于“相对于 base 的文件路径去掉扩展名”。`hello-world.md` → `hello-world`。这个 id 就是路由参数。

---

## 4. 动态路由：`[...slug].astro` 如何变成很多页面

Astro 的路由由 `src/pages/` 下的文件名决定：

| 文件 | 生成的网址 |
| --- | --- |
| `pages/index.astro` | `/` |
| `pages/about.astro` | `/about` |
| `pages/blog/[...slug].astro` | `/blog/任意路径` |

`[...slug]` 叫 **rest parameter（剩余参数）**：`slug` 可以接收多段路径，所以以后把文章放进子目录也能工作。

静态站点没有服务器来“根据请求查文章”，所以要在构建时把路径全部列出来：

```astro
export async function getStaticPaths() {
  const posts = await getCollection('blog');
  return posts.map((post) => ({
    params: { slug: post.id },   // 决定生成哪个 URL
    props: { post },             // 把数据交给页面
  }));
}
```

Astro 拿到这个数组后，会循环生成页面：

```text
post.id = "hello-world"  ──►  dist/blog/hello-world/index.html
post.id = "example"      ──►  dist/blog/example/index.html
```

页面里通过 `Astro.props.post` 拿到当前文章。

**这就是为什么加文章不用改代码**：`getStaticPaths()` 每次构建都会重新读取集合，路径列表自动更新。

> 之前文件叫 `[slug].astro`，只能匹配一层路径；换成 `[...slug].astro` 后兼容性更好。旧的 `[slug].astro` 必须删除，否则两个路由会冲突。

---

## 5. Markdown 如何变成 HTML

流程分四步：

1. **读取**：`glob()` loader 找到 `.md` 文件。
2. **拆分**：frontmatter 被解析成 `post.data`，正文保留为内容体。
3. **校验与渲染**：`schema` 校验数据；`render(post)` 把 Markdown 语法编译成 HTML。
4. **插入页面**：`<Content />` 把这段 HTML 放进 `PostLayout.astro` 的 `<slot />` 位置。

`slot` 可以理解成“占位符”：父组件写 `<PostLayout>这里的内容</PostLayout>`，内容会出现在子组件 `<slot />` 的地方。

生成的 HTML 默认没有任何样式类，所以本项目在 `global.css` 里用 `.prose h2`、`.prose pre`、`.prose blockquote` 等选择器统一控制文章排版。这就是“内容与设计分离”：Markdown 只管文字，CSS 只管长相。

---

## 6. Git 和 GitHub 的作用

**Git** 是装在你电脑上的版本管理工具。它把项目历史存成一系列快照（commit）：

```text
工作区（你正在编辑的文件）
   │  git add .        → 暂存区（准备提交的变化）
   │  git commit       → 本地仓库（一个永久快照）
   └── git push       → GitHub（云端副本）
```

常用概念：

- **commit**：一次有意义的保存，带说明文字。
- **branch**：平行的工作线；本项目的主分支是 `main`。
- **remote**：远程仓库的别名，通常叫 `origin`。
- **pull**：从远程取回别人的改动。

**GitHub** 托管这个远程仓库，并提供网页界面。它本身不运行你的网站；它的价值在于保存历史、协作，以及——最重要的——**通过 webhook 通知 Cloudflare 有新代码到了**。

`.gitignore` 列出不要提交的文件：依赖（`node_modules/`）、构建产物（`dist/`）、自动生成内容（`.astro/`）、环境变量（`.env*`）。这些文件可以由命令重建，或者包含私密信息。

---

## 7. Cloudflare Pages 如何部署静态网站

```text
你 git push
    │
    ▼
GitHub 收到新 commit ──webhook──► Cloudflare Pages
                                      │
                                      ├─ git clone 仓库
                                      ├─ npm install
                                      ├─ npm run build  →  dist/
                                      └─ 上传 dist/ 到全球 CDN
                                             │
访客 ──DNS──► Cloudflare 边缘节点 ──► 返回 HTML/CSS
```

几个要点：

- **CDN**：Cloudflare 在全世界有很多节点。访客拿到的是离自己最近的副本，所以快。
- **DNS**：把域名翻译成 IP。CNAME 记录表示“这个域名是另一个域名的别名”，例如 `www.example.com` → `xxx.pages.dev`。
- **HTTPS**：Cloudflare 为域名签发并自动续期 TLS 证书，浏览器和 CDN 之间加密。`Always use HTTPS` 可以把 HTTP 自动跳转到 HTTPS。
- **自定义域名**：在 Pages 项目里添加域名，按提示配置 DNS，等生效后把 `SITE_URL` 改成新域名并重新部署。
- **404 页面**：构建产物里的 `404.html` 会被 Pages 用作“找不到页面”的响应，所以前几节看到的自定义 404 在公网也有效。
- **免费额度**：个人博客的流量通常远低于免费套餐上限。域名需要单独购买，本项目没有替你购买任何东西。

---

## 8. 把整条链串起来：发布一篇文章时发生了什么

1. 你在 `src/content/blog/` 新建 `notes-on-light.md`，写好 frontmatter 和正文。
2. `git add . && git commit -m "new post" && git push`。
3. GitHub 通知 Cloudflare Pages。
4. Cloudflare 执行 `npm run build`：
   - `glob()` 读到新文件；
   - Zod 校验 frontmatter；
   - `getStaticPaths()` 多返回一项 `{ slug: 'notes-on-light' }`；
   - `render(post)` 把 Markdown 编译成 HTML；
   - 生成 `dist/blog/notes-on-light/index.html`；
   - 首页、归档页、RSS、sitemap 都自动包含新文章。
5. Cloudflare 把新的 `dist/` 发布到 CDN。
6. 访客打开 `/blog/notes-on-light/`，看到新文章。

首页代码从头到尾没有改过——这就是内容与页面分离带来的好处。

---

## 9. 建议的练习

1. 修改 `src/consts.ts` 里的 `AUTHOR`，看页面如何变化。
2. 新建一篇文章，故意漏写 `description`，运行 `npm run check`，观察校验错误。
3. 在文章里加一个代码块和表格，看 `.prose` 样式如何生效。
4. 把文章放进 `src/content/blog/notes/`，验证 `/blog/notes/<文件名>/` 能访问（体会 `[...slug]` 的作用）。
5. 改 `global.css` 顶部的 `--rule` 或 `--muted`，看整站配色如何统一变化。
6. 本地 `npm run build` 后用 `npm run preview` 检查 `dist/` 的真实效果。
