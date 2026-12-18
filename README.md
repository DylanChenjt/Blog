# Dylan's Blog

一个用 Astro 7 搭建的个人博客 / 数字花园。深色玻璃拟态风格，全屏封面 hero、圆形头像、玻璃引言卡、带徽章的文章卡片。所有文章都是 Markdown 文件，内容与页面设计完全分离，静态输出、免费托管、易于迁移。

线上地址：<https://dylanchenjt.cc.cd>

---

## 1. 功能一览

| 功能 | 说明 |
| --- | --- |
| 文章系统 | Markdown + Content Layer，frontmatter 由 Zod 校验 |
| 首页 | 全屏 hero、热点新闻（微博/知乎/头条 + X/YouTube/Spotify）、最新文章卡片 |
| 归档 | `/archive/` 按年份分组，每页 10 篇，自动分页 |
| 标签 | `/tags/` 标签云 + `/tags/<tag>/` 标签详情页 |
| 站内搜索 | `/search/` 纯前端搜索，索引来自构建时生成的 `/search-index.json` |
| 文章目录 | 自动读取二、三级标题，≥2 个标题时显示 TOC |
| 数学公式 | KaTeX（`remark-math` + `rehype-katex`），支持 `$...$` 与 `$$...$$` |
| 代码块增强 | 行号 + 右上角「复制」按钮（悬停显示，触屏常显） |
| 每篇独立封面 | frontmatter 的 `cover` 字段，用于卡片背景与文章横幅 |
| 草稿 | `draft: true`，仅开发模式可见，生产构建自动隐藏 |
| 相关文章 | 共享标签 ×2 + 同分类 ×1 打分取前 3；无匹配时回退为最新文章 |
| 阅读体验 | 阅读时间、上一篇/下一篇、分享（复制链接 / 微博 / X） |
| 评论 | Giscus（GitHub Discussions），未配置时自动隐藏 |
| 访问量 | 页脚调用 abacus 免费计数接口，失败时显示 `—` |
| SEO | canonical、OG/Twitter、JSON-LD、RSS、sitemap、robots.txt |
| 性能与安全 | 响应式图片、preload、`_headers` 安全头与缓存策略 |
| CI | GitHub Actions：push / PR 时 `npm ci` + `check` + `build` |

> 站点界面标签目前是英文（Home / Archive / Tags / About），文章与关于页为中文，`<html lang="zh-CN">`。

---

## 2. 当前状态（已实际验证）

| 检查项 | 结果 |
| --- | --- |
| 本机默认 Node | v22.22.2（**Astro 7 不支持，会直接拒绝启动**） |
| 可用的 Node | v24.11.1，位于 `D:\软件\node.js` |
| 项目 Astro 版本 | 7.4.13 |
| `npm run check` | 0 errors / 0 warnings / 0 hints |
| `npm run build` | 成功，生成 12 个页面 + sitemap + search-index.json |
| 无头浏览器实测 | 首页、文章页、标签页、搜索页、归档页均正常渲染 |

> 注意：开发模式下 `/sitemap-index.xml` 返回 404 是正常的，sitemap 只在 `npm run build` 后生成。

---

## 3. 运行前必做：使用正确的 Node 版本

Astro 7 要求 Node `>=22.23.4`。这台机器默认 PATH 中的 Node 是 22.22.2，直接运行 `npm run dev` 会看到：

```text
Node.js v22.22.2 is not supported by Astro!
Please upgrade Node.js to a supported version: ">=22.23.4"
```

**临时解决（每个新终端执行一次）：**

Git Bash：

```bash
export PATH="/d/软件/node.js:$PATH"
node --version   # 应显示 v24.11.1
```

PowerShell：

```powershell
$env:PATH = "D:\软件\node.js;$env:PATH"
node --version
```

**长期解决（推荐）：** 从 <https://nodejs.org> 安装 Node 24 LTS 并覆盖 PATH；或在 VS Code 的终端配置里把 `D:\软件\node.js` 放到 PATH 最前面。项目里的 `.node-version` 记录了推荐版本。

本项目没有为了绕过这个提示而降级 Astro。

---

## 4. 常用命令

```bash
npm install       # 安装依赖
npm run dev       # 本地开发，http://localhost:4321
npm run check     # TypeScript + Astro 类型检查
npm run build     # 生产构建，输出到 dist/
npm run preview   # 本地预览构建产物
```

安装新依赖时，请保持与 Cloudflare 一致的 npm 版本，避免锁文件再次出问题：

```bash
npm_config_registry=https://registry.npmjs.org npx -y npm@10.9.2 install <包名>
```

---

## 5. 热点新闻数据源

首页「热点新闻」有 6 个标签页：

| 来源 | 数据接口 | 说明 |
| --- | --- | --- |
| 微博热搜 / 知乎热榜 / 头条热榜 | `https://60s.viki.moe/v2/`（浏览器直连） | 60s API，无需代理 |
| X 趋势 | `/api/hot?source=x` | Worker 抓取 getdaytrends（美国区），失败时回退 trends24 |
| YouTube 热门 | `/api/hot?source=youtube` | Worker 依次尝试 Invidious 公共实例（美国区） |
| Spotify Top 50 | `/api/hot?source=spotify` | Worker 抓取 Spotify 官方 Top 50 Global 歌单嵌入页 |

国外三个来源由 `worker/index.js`（Cloudflare Worker）在服务端抓取并归一化为 `{title, link, hot}`，带 10 分钟边缘缓存，浏览器只请求同域的 `/api/hot`，因此不受跨域限制。`wrangler.toml` 里 `main = "worker/index.js"`、`run_worker_first = true`，非 `/api/*` 请求原样交给 `env.ASSETS` 提供静态文件。

注意：这三个国外源依赖第三方页面/公共实例，页面改版或实例失效时对应标签会显示「热点暂时获取不到，请稍后再试」，不影响其他标签。

---

## 6. 项目结构

```text
my-blog/
├── .github/workflows/ci.yml    # GitHub Actions：check + build
├── public/
│   ├── images/                 # cover*.webp / avatar*.webp / 文章封面
│   ├── favicon.svg
│   ├── og-image.jpg            # 社交分享预览图（1200×630）
│   ├── robots.txt              # 允许收录并指向 sitemap
│   └── _headers                # Cloudflare 静态资源响应头（安全头 + 缓存）
├── src/
│   ├── components/
│   │   ├── Header.astro        # 导航（自动高亮当前页）+ 搜索入口
│   │   ├── Footer.astro        # 页脚 + 访问量计数
│   │   ├── HotNews.astro       # 首页热点新闻（客户端获取热榜）
│   │   ├── PostCard.astro      # 文章卡片（封面、标签、描述）
│   │   └── Comments.astro      # Giscus 评论（未配置时不渲染）
│   ├── utils/
│   │   ├── posts.ts            # 已发布文章、URL、标签 slug、相关文章
│   │   └── reading.ts          # 估算阅读时间
│   ├── layouts/
│   │   ├── BaseLayout.astro    # HTML 骨架、SEO、KaTeX 样式、复制按钮脚本
│   │   └── PostLayout.astro    # 文章版式：TOC、封面、标签、分享、相关文章、评论
│   ├── content/
│   │   └── blog/
│   │       ├── hello-world.md
│   │       └── building-this-blog.md
│   ├── pages/
│   │   ├── index.astro         # 首页
│   │   ├── about.astro         # 关于
│   │   ├── archive/[...page].astro  # 归档（分页）
│   │   ├── tags/index.astro    # 标签云
│   │   ├── tags/[tag].astro    # 标签详情
│   │   ├── search.astro        # 站内搜索页
│   │   ├── search-index.json.ts# 构建时生成搜索索引
│   │   ├── 404.astro           # 自定义 404
│   │   ├── rss.xml.ts          # RSS 订阅
│   │   └── blog/[...slug].astro# 文章详情（动态路由）
│   ├── styles/global.css       # 全部视觉样式与设计变量
│   ├── consts.ts               # 站点配置（标题、网址、Giscus 等）
│   └── content.config.ts       # 内容集合 + 类型校验
├── worker/index.js             # Worker：/api/hot 代理 X / YouTube / Spotify
├── astro.config.mjs            # site、sitemap、KaTeX 的 unified 配置
├── wrangler.toml               # Workers 静态资源部署配置
├── package.json
├── .node-version
├── README.md
└── LEARNING.md                 # 初学者学习报告
```

---

## 7. 如何发表一篇文章

在 `src/content/blog/` 新建一个 `.md` 文件即可，不需要改首页代码。

```markdown
---
title: "文章标题"
description: "一句话摘要，用于卡片、SEO 和搜索。"
pubDate: 2026-12-18
category: "Technology"
tags: ["Astro", "Web"]
cover: "/images/cover-astro.webp"
draft: false
---

正文从这里开始……
```

规则：

- 文件名（不含扩展名）就是文章的 URL：`my-first-post.md` → `/blog/my-first-post/`；支持子目录。
- 必填字段：`title`、`description`、`pubDate`、`category`。
- 可选字段：`tags`（默认 `[]`）、`cover`（图片路径，省略时卡片用默认封面）、`draft`（默认 `false`）。
- `draft: true` 的文章只在 `npm run dev` 时出现；`npm run build` 后不会进入页面、RSS、sitemap 和搜索索引。
- 日期写 `2026-12-18`，`z.coerce.date()` 会自动转成日期对象。
- 首页显示最新 5 篇；归档每页 10 篇；标签页、相关文章、搜索索引都会自动更新。

写作小抄：

- 数学公式：行内 `$E = mc^2$`，独立 `$$ ... $$`。
- 目录：写至少 2 个 `##` 或 `###` 标题就会自动生成。
- 代码块：直接写围栏代码块，行号和复制按钮自动出现。

---

## 8. 评论（Giscus）如何启用

评论组件已经写好，但需要你在 GitHub 上完成两步（需要仓库管理员权限，我无法代劳）：

1. 打开 <https://github.com/DylanChenjt/Blog> → **Settings → Features** → 勾选 **Discussions**。
2. 打开 <https://giscus.app>，在 Repository 填 `DylanChenjt/Blog`，按提示安装 giscus App，Category 选一个（例如 `Announcements`），页面会生成 `data-category-id`。
3. 把该值填进 `src/consts.ts` 的 `GISCUS.categoryId`，提交并推送。

`categoryId` 为空时，文章底部不会渲染评论区，也不会有任何报错。

---

## 9. 访问量计数

页脚的数字来自 [abacus](https://abacus.jasoncameron.dev) 的免费计数接口（无后端、无账号）：

- 每次打开页面会请求 `https://abacus.jasoncameron.dev/hit/dylan-blog/site-pv`，返回值 +1。
- 接口不可用或被拦截时，页脚显示 `—`，不影响其它功能。
- 想换成自己的命名空间，改 `src/components/Footer.astro` 里的 URL 即可（建议加上前缀避免和别人撞名）。

---

## 10. 定制你的博客

| 想改什么 | 改哪里 |
| --- | --- |
| 站点名、描述、作者、语言 | `src/consts.ts` |
| 部署网址 | `src/consts.ts` 的 `SITE_URL` |
| Giscus 评论 | `src/consts.ts` 的 `GISCUS` |
| 颜色、字体、间距 | `src/styles/global.css` 顶部的 `:root` 变量 |
| 导航项目 | `src/components/Header.astro` 的 `links` 数组 |
| 关于页文字 | `src/pages/about.astro` |
| 首页介绍文字 | `src/pages/index.astro` 的 `.hero` 区块 |
| favicon | `public/favicon.svg` |

---

## 11. 部署（GitHub + Cloudflare Workers）

当前实际部署方式：

- **代码仓库**：<https://github.com/DylanChenjt/Blog>（`main` 分支）
- **托管**：Cloudflare Workers Static Assets（配置在 `wrangler.toml`，`[assets] directory = "./dist"`，`not_found_handling = "404-page"`）
- **构建**：Cloudflare Workers Builds，环境变量 `NODE_VERSION=24.11.1`
- **域名**：`dylanchenjt.cc.cd`（DNS 托管在 Cloudflare，Custom Domain 绑定到 Worker）

发文章只需：

```bash
git add .
git commit -m "Add new post"
git push origin main
```

Cloudflare 会自动拉取、`npm run build`、部署。推送若遇到代理 502，可以试：

```bash
git -c http.version=HTTP/1.1 push origin main
# 或
env -u https_proxy -u http_proxy -u HTTPS_PROXY -u HTTP_PROXY git push origin main
```

**首次从零部署的要点：**

1. Cloudflare Dashboard → Workers & Pages → 创建 Worker 并连接 GitHub 仓库（或使用 Pages）。
2. 构建命令 `npm run build`，输出目录 `dist`，部署命令 `npx wrangler deploy`。
3. 环境变量 `NODE_VERSION=24.11.1`。
4. `package-lock.json` 必须用 npm 10.9.2 在官方 registry 下生成（包含 musl 平台可选依赖），不要手工合并，也不要用 npm 11 重新生成。
5. 在 Worker → Settings → Domains & Routes → Add Custom Domain 绑定 `dylanchenjt.cc.cd`。

### 11.1 绑定 www 子域（待完成）

目前 `www.dylanchenjt.cc.cd` 还没有解析。推荐做法（任选其一）：

- **简单**：在 Cloudflare 的域名 DNS 里给 `www` 加一条 CNAME，指向 `dylanchenjt.cc.cd`（开启代理），并在 Worker 的 Domains & Routes 里把 `www.dylanchenjt.cc.cd` 也加为 Custom Domain。
- **规范**：只让根域名提供服务，给 `www` 加一条 Redirect Rule（Rules → Redirect Rules），301 跳转到 `https://dylanchenjt.cc.cd/$1`，保持 SEO 权重集中。

### 11.2 域名续期

域名通过 DNSHE 注册，免费域名有效期 1 年，到期前 180 天内可以续期。请在到期前登录 DNSHE 完成续期。

---

## 12. 故障排查

| 现象 | 原因与处理 |
| --- | --- |
| `Node.js v22.22.2 is not supported` | 按第 3 节切换到 Node 24 |
| `markdown.remarkPlugins ... no longer installed` / 提示 Sätteri | Astro 7 默认使用 Sätteri 处理器；KaTeX 需要用 `@astrojs/markdown-remark` 的 `unified({ remarkPlugins, rehypePlugins })` 显式启用 remark/rehype 管线（见 `astro.config.mjs`） |
| 构建时报 frontmatter 校验错误 | 按提示补齐 `title` / `description` / `pubDate` / `category` |
| 新文章页面 404 | 确认文件名即 URL，路径为 `/blog/<文件名>/`，并重新构建 |
| 草稿文章没出现 | 生产构建会隐藏 `draft: true`；本地 `npm run dev` 才能看到 |
| 开发模式 `/sitemap-index.xml` 404 | 正常，sitemap 只在构建时生成 |
| Cloudflare 报 `npm error Invalid Version` 或 `Missing: @img/sharp-linuxmusl-x64 from lock file` | 用 npm 10.9.2 + 官方 registry 重新生成锁文件，不要手改 |
| Cloudflare 构建时 Node 版本错误 | 确认构建环境变量 `NODE_VERSION=24.11.1` 已添加 |
| 改完代码但 Cloudflare 没更新 | 需要触发一次**新部署**（推送新提交或在面板 Create deployment），旧部署的「重试」会复用旧 commit |
| 页脚访问量显示 `—` | abacus 接口暂时不可用或被浏览器拦截，属正常降级 |
| 评论区不显示 | 按第 8 节开启 Discussions 并填写 `GISCUS.categoryId` |

初学者逐概念讲解见 [LEARNING.md](./LEARNING.md)。
