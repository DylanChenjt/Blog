# 提示词骨架（通用模板）

所有 7 套提示词共用此骨架。`{{...}}` 为占位符，阶段 1 拿到真猫照片后由 `anchors.md` 填充。

## 结构（7 段）

```
[主体 Subject] + [风格 Style] + [构图 Composition] + [光影 Lighting] + [色调 Palette] + [背景 Background] + [负向词 Negative]
```

## 逐段填写规则

### 1. 主体 Subject（最重要，锚点原样嵌入）
- 开头必须是真猫锚点清单原文（毛色花纹 / 眼睛 / 脸型神态 / 标志细节），逐条写清。
- 结尾固定加：`based on a real cat photo, keep distinctive markings and natural proportions, do not humanize the face`
- 中文写法：「以真实猫咪照片为原型，保留 {{斑纹/眼睛颜色/脸型/标志细节}} 等特征，五官比例自然，不要拟人化人脸。」

### 2. 风格 Style
- 从 `STYLES.md` 对应套系取风格串，注入 refs/keywords.md 的匹配关键词。
- 中文写画风感觉，英文写流派术语（如 `Japanese thick-paint illustration`, `flat vector badge`, `ink wash sumi-e`, `3D Pixar-style render`）。

### 3. 构图 Composition
- 头像：正面或 3/4 侧面、头部占画面 60–70%、居中、圆形安全区（社交头像会被裁成圆形）。
- 背景：中心区留白低对比（正文宽 760px，玻璃拟态文字层要叠在中间），主体偏边缘或弱化。

### 4. 光影 Lighting
- 按套系写：柔光 / 逆光轮廓 / 发光边缘 / 窗光。
- 背景需注明：`soft, low-contrast center area to keep overlaid text readable`。

### 5. 色调 Palette
- 强制对齐博客主题色 `#9fd8e8`（青蓝）。
- 写法：`dominant palette centered on teal-cyan #9fd8e8, deep navy shadows, minimal saturated red`。

### 6. 背景 Background
- 头像套系：青绿发光+星点 / 纯色徽章底 / 宣纸留白 / 柔和渐变。
- 背景套系：深蓝水下星点 / 极光玻璃 / 暖调窗台。

### 7. 负向词 Negative（固定，不随套系变）
- EN：`extra limbs, human face, human hands, text, letters, watermark, signature, distorted eyes, mutated paws, blurry, low quality, oversaturated`
- 中文对应变体供 MiniMax 中文模式使用。

## 两种写法（同一套给两种）

### ChatGPT 版：自然段落式
ChatGPT 生图理解连贯叙述，用一个或多个自然段把 7 段串起来，锚点写在第一段：

```
A portrait of a cat based on a real photo: {{毛色花纹}}, {{眼睛}}, {{脸型神态}}, {{标志细节}}. Keep distinctive markings and natural cat proportions; do not humanize the face. Style: {{风格}}. Composition: {{构图}}. Lighting: {{光影}}. Palette: {{色调}}. Background: {{背景}}. Avoid: {{负向词}}.
```

### MiniMax 版：关键词逗号串
MiniMax 对标签式关键词响应更好，用逗号分隔、权重词前置：

```
real cat photo reference, {{毛色花纹}}, {{眼睛}}, {{脸型神态}}, {{标志细节}}, keep markings, natural proportions, not humanized, {{风格}}, {{构图}}, {{光影}}, {{色调}}, {{背景}}, --no text, watermark, human face, extra limbs, distorted eyes
```

## 每轮收敛时的改法（阶段 3）
- **保留项**：胜出候选的锚点段 + 风格主词原样不动。
- **微调项**：只动构图 / 光影 / 色调三个段里的 1–2 个变量。
- **被否项**：记录到 `rounds/rN.md` 的「被否原因」，避免下轮重复。
- **禁止**：不要在同一轮同时改风格 + 构图 + 色调，否则无法归因是哪一项起作用。
