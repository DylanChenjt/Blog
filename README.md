# My Blog

一个用 Astro 搭建的个人博客 / 数字花园。深色玻璃拟态风格（ inspired by baigei.cc ），全屏封面 hero、圆形头像、玻璃引言卡、带徽章的文章卡片。所有文章都是 Markdown 文件，内容与页面设计完全分离，静态输出、免费托管、易于迁移。

---

## 1. 当前状态（已实际验证）

| 检查项 | 结果 |
| --- | --- |
| 本机默认 Node | v22.22.2（**Astro 7 不支持，会直接拒绝启动**） |
| 可用的 Node | v24.11.1，位于 `D:\软件\node.js` |
| 项目 Astro 版本 | 7.4.13（读取 `node_modules/astro/package.json`，非模板推断） |
| `npm run check` | 0 errors / 0 warnings / 0 hints |
| `npm run build` | 成功，生成 6 个页面 + sitemap |
| `/blog/hello-world` | 200，原来的 404 已修复 |

HTTP 实测：`/`、`/about`、`/archive`、`/blog/hello-world`、`/blog/example`、`/rss.xml` 均返回 200；不存在的路径返回 404。

> 注意：开发模式下 `/sitemap-index.xml` 返回 404 是正常的，sitemap 只在 `npm run build` 后生成。

---

## 2. 运行前必做：使用正确的 Node 版本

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

**长期解决（推荐）：** 从 <https://nodejs.org> 安装 Node 24 LTS，安装时选择覆盖 PATH；或在 VS Code 的终端配置里把 `D:\软件\node.js` 放到 PATH 最前面。项目里的 `.node-version` 文件记录了推荐版本，供版本管理器读取。

本项目没有为了绕过这个提示而降级 Astro。

---

## 3. 常用命令

```bash
npm install       # 安装依赖
npm run dev       # 本地开发，http://localhost:4321
npm run check     # TypeScript + Astro 类型检查
npm run build     # 生产构建，输出到 dist/
npm run preview   # 本地预览构建产物
```

这个项目的页面是纯静态构建的。只有首页的「热点新闻」板块会向浏览器发送一小段 JavaScript，在客户端请求 `60s API`（`https://60s.viki.moe/v2/`）获取微博 / 知乎 / 头条热榜，并缓存在 sessionStorage 10 分钟；接口不可用时自动降级提示，不影响其余页面。

---

## 4. 项目结构

```text
my-blog/
├── public/
│   ├── images/                 # cover.webp / cover-sm.webp / avatar.webp / avatar-sm.webp
│   ├── favicon.svg
│   ├── og-image.jpg            # 社交分享预览图（1200×630）
│   ├── robots.txt              # 允许收录并指向 sitemap
│   └── _headers                # Cloudflare 静态资源响应头（安全头 + 缓存）
├── src/
│   ├── components/
│   │   ├── Header.astro        # 导航（自动高亮当前页）
│   │   ├── Footer.astro        # 页脚 + RSS 链接
│   │   ├── HotNews.astro       # 首页热点新闻（客户端获取热榜）
│   │   └── PostCard.astro      # 首页文章列表项
│   ├── utils/
│   │   └── reading.ts          # 估算阅读时间
│   ├── layouts/
│   │   ├── BaseLayout.astro    # HTML 骨架、SEO、全局样式
│   │   └── PostLayout.astro    # 文章页版式 + 上一篇/下一篇
│   ├── content/
│   │   └── blog/
│   │       ├── hello-world.md
│   │       └── example.md
│   ├── pages/
│   │   ├── index.astro         # 首页
│   │   ├── about.astro         # 关于
│   │   ├── archive.astro       # 归档（按年份分组）
│   │   ├── 404.astro           # 自定义 404
│   │   ├── rss.xml.ts          # RSS 订阅
│   │   └── blog/
│   │       └── [...slug].astro # 文章详情（动态路由）
│   ├── styles/
│   │   └── global.css          # 全部视觉样式与设计变量
│   ├── consts.ts               # 站点名称、网址、作者等配置
│   └── content.config.ts       # 内容集合 + 类型校验
├── astro.config.mjs
├── wrangler.toml               # Workers 服务部署静态文件的配置
├── package.json
├── .node-version
├── README.md
└── LEARNING.md                 # 初学者学习报告
```

---

## 5. 如何发表一篇文章

在 `src/content/blog/` 新建一个 `.md` 文件即可，不需要改首页代码。

```markdown
---
title: "My First Post"
description: "An introduction."
pubDate: 2026-11-29
category: "Technology"
---

# Introduction

Write something here.
```

规则：

- 文件名（不含扩展名）就是文章的 URL：`my-first-post.md` → `/blog/my-first-post/`。
- 支持子目录，例如 `notes/2026/thing.md` → `/blog/notes/2026/thing/`。
- 首页显示按 `pubDate` 倒序排列的最新 5 篇；归档页显示全部文章。
- `content.config.ts` 会校验 frontmatter：缺字段或类型写错，构建会直接报错，不会静静地产出坏页面。
- 日期建议写 `2026-11-29`，`z.coerce.date()` 会自动转成日期对象。

---

## 6. 定制你的博客

| 想改什么 | 改哪里 |
| --- | --- |
| 站点名、描述、作者 | `src/consts.ts` |
| **部署网址（必须改）** | `src/consts.ts` 的 `SITE_URL`，以及 `astro.config.mjs` 会读取它 |
| 颜色、字体、间距 | `src/styles/global.css` 顶部的 `:root` 变量 |
| 导航项目 | `src/components/Header.astro` 的 `links` 数组 |
| 关于页文字 | `src/pages/about.astro` |
| 首页介绍文字 | `src/pages/index.astro` 的 `.hero` 区块 |
| favicon | `public/favicon.svg` |

界面文案目前是英文（延续初始模板风格）；文章用什么语言写都可以，中文完全支持。

---

## 7. 部署到 GitHub + Cloudflare Pages

### 7.1 推送到 GitHub

先检查要提交的内容：

```bash
git status
git add .
git commit -m "Build personal blog with Astro"
```

在 GitHub 网页上创建一个**空仓库**（不要勾选 README / license，避免冲突），然后：

```bash
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git branch -M main
git push -u origin main
```

如果本机装了 GitHub CLI，也可以一步完成：

```bash
gh repo create <仓库名> --public --source=. --remote=origin --push
```

仓库可以设为 private，Cloudflare Pages 同样能读取。`.gitignore` 已经排除了 `node_modules/`、`dist/`、`.astro/` 和 `.env*`，不要提交密钥或个人信息。

### 7.2 Cloudflare Pages

1. 登录 Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**，授权 GitHub 并选择仓库。
2. 构建设置：
   - Framework preset：**Astro**
   - Build command：`npm run build`
   - Build output directory：`dist`
   - Root directory：留空（仓库根目录就是项目根目录）
   - Environment variables：新增 `NODE_VERSION = 24.11.1`（Astro 7 需要 ≥22.23.4；若 Cloudflare 当前不接受该值，请按其文档改用一个受支持的 22.23.4+ 或 24.x 版本）
> 如果你用的是 **Cloudflare Workers 服务（Workers Builds）** 而不是 Pages，仓库里已提供 `wrangler.toml`，把 `dist/` 作为静态资源部署。构建设置里保持 `部署命令 = npx wrangler deploy`，并确保 `NODE_VERSION=24.11.1`、构建令牌已配置。发文章后同样只需 `git push`，Workers Builds 会自动构建并部署。

3. 点击 **Save and Deploy**。首次部署成功后会得到一个 `https://<项目名>.pages.dev` 网址。
4. 回到 `src/consts.ts`，把 `SITE_URL` 改成这个真实网址（或你的自定义域名），提交并推送，会自动重新部署。canonical、RSS、sitemap 都会使用这个地址。

### 7.3 绑定自己的域名

1. Cloudflare Dashboard → 你的 Pages 项目 → **Custom domains** → **Add custom domain**。
2. 按提示在 DNS 里添加记录：
   - 根域名 `example.com`：添加 CNAME 指向 `<项目名>.pages.dev`（Cloudflare 会做 CNAME 扁平化），或按面板给出的 A 记录填写。
   - `www.example.com`：添加 CNAME 指向 `<项目名>.pages.dev`。
3. 把 `SITE_URL` 改为 `https://example.com` 并重新部署。
4. DNS 生效可能需要几分钟到几小时。

**HTTPS / DNS / 自动部署的原理（简述）：**

- DNS 把人类可读的域名解析成 IP 地址；CNAME 表示“这个名字是另一个名字的别名”。
- Cloudflare 在域名前面充当反向代理；证书由 Cloudflare 自动签发和续期，所以你不用自己配置 HTTPS。可在 SSL/TLS 设置里开启 **Always use HTTPS**。
- 每次 `git push`，GitHub 通过 webhook 通知 Cloudflare；Cloudflare 拉取代码、安装依赖、执行 `npm run build`、把 `dist/` 上传到全球 CDN。静态文件不需要服务器运行，因此成本几乎为零。
- 构建产物里的 `404.html` 会被 Pages 用作“页面不存在”时的响应。

我没有替你创建 GitHub 仓库、购买域名或开通任何付费服务——这些步骤需要你登录自己的账号完成。

---

## 8. 修改文件清单

**修改的文件**

- `src/content.config.ts` — 改用 Astro 7 的 `glob()` loader（404 的根本修复），并把 `z` 改为 `astro/zod`
- `src/pages/index.astro` — 移除硬编码文章，改为读取内容集合
- `astro.config.mjs` — 设置 `site` 并启用 sitemap
- `package.json` — 新增 RSS / sitemap / 检查工具依赖与 `check` 脚本
- `package-lock.json` — 依赖安装结果
- `public/favicon.svg` — 换成极简字母标记
- `.gitignore` — 补充缓存、环境变量、日志规则

**新增的文件**

- `src/consts.ts`、`src/styles/global.css`
- `src/components/Header.astro`、`Footer.astro`、`PostCard.astro`
- `src/layouts/BaseLayout.astro`、`PostLayout.astro`
- `src/pages/about.astro`、`archive.astro`、`404.astro`、`rss.xml.ts`
- `src/pages/blog/[...slug].astro`
- `src/content/blog/example.md`
- `public/images/.gitkeep`、`.node-version`、`LEARNING.md`
- `public/images/cover.webp`、`public/images/avatar.webp` — AI 生成的原创封面与头像（深色海洋幻想风格）

**删除的文件**

- `src/pages/blog/[slug].astro` — 被 `[...slug].astro` 取代，避免路由冲突
- `public/favicon.ico` — 模板自带的 Astro 图标，改用 `favicon.svg`

---

## 9. 技术架构说明

- **构建时生成（SSG）**：`npm run build` 时 Astro 把 Markdown 和 `.astro` 组件编译成纯 HTML/CSS，输出到 `dist/`。运行时没有框架 JavaScript。
- **内容层（Content Layer）**：`content.config.ts` 用 `glob()` 读取 `src/content/blog/*.md`，用 Zod schema 校验 frontmatter，生成带类型的 `CollectionEntry<'blog'>`。
- **动态路由**：`[...slug].astro` 的 `getStaticPaths()` 在构建时为每个条目返回一个 `params.slug`，从而生成对应的静态页面；`[...slug]` 支持多层路径。
- **组件与布局**：`BaseLayout` 负责 HTML 骨架和 SEO，`PostLayout` 负责文章版式，`PostCard` 负责列表项；页面只负责取数据和组装。
- **样式**：全部集中在 `global.css`，用 CSS 变量管理配色和字体，没有引入 UI 框架。2026-12 改为深色玻璃拟态风格：全屏封面 hero（`/images/cover.webp`）+ 圆形头像（`/images/avatar.webp`）+ 毛玻璃引言卡（`backdrop-filter`），文章卡片带日期/分类徽章、标题条与摘要；移动端用 `<details>` 实现无 JS 汉堡菜单。配图为 AI 生成的原创图，非他人网站素材。
- **SEO 与无障碍**：canonical、Open Graph、Twitter card、RSS、sitemap、语义化标签、`aria-current`、跳转主内容的 skip link、键盘焦点样式、`prefers-reduced-motion`。

---

## 10. 故障排查

| 现象 | 原因与处理 |
| --- | --- |
| `Node.js v22.22.2 is not supported` | 按第 2 节切换到 Node 24 |
| `The collection "blog" does not exist or is empty` | 检查 `content.config.ts` 是否有 `loader: glob(...)`，且 `base` 路径正确 |
| 构建时报 frontmatter 校验错误 | 按提示补齐 `title` / `description` / `pubDate` / `category` |
| 新文章页面 404 | 确认文件名即 URL，路径为 `/blog/<文件名>/`，并重新构建 |
| 开发模式 `/sitemap-index.xml` 404 | 正常，sitemap 只在构建时生成 |
| 首页样式错乱 | 确认 `BaseLayout` 中 `import '../styles/global.css'` 存在 |
| Cloudflare 报 `npm error Invalid Version` 或 `Missing: @img/sharp-linuxmusl-x64 from lock file` | `package-lock.json` 必须由与 Cloudflare 相同的 npm 10.9.2 生成，且包含全部平台的可选依赖。本项目锁文件已用 npm 10.9.2 在官方 registry 下重新生成，覆盖 glibc/musl 等平台，直接重新推送即可。不要手动合并锁文件，也不要用 npm 11 重新生成 |
| Cloudflare 构建时 Node 版本错误 | 确认构建环境变量 `NODE_VERSION=24.11.1` 已添加 |
| 改完代码但 Cloudflare 没更新 | 必须触发一次**新部署**（推送新提交或在面板点 Create deployment），旧部署的「重试」会复用旧 commit |

初学者逐概念讲解见 [LEARNING.md](./LEARNING.md)。
