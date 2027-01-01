# 参考图风格关键词库

来源：用户 2026-12-18 15:47 会话「横向比较几张图片」上传的 6 张图（3 人物 + 3 猫）。
用途：阶段 2/3 把与目标风格匹配的关键词注入提示词的「风格 / 色调 / 构图」段。

## 六张参考图档案

| # | 主体 | 画风与技法 | 色调 | 情绪 | 构图 | 来源线索 |
|---|---|---|---|---|---|---|
| 1 | 蓝发古风少女持梅花折扇 | 线稿＋水彩笔触，发丝布料有手绘颗粒感 | 靛蓝/白/金 | 含蓄、温柔（扇子半遮面） | 半身特写，留白背景淡蓝笔刷+云纹 | 小红书水印 |
| 2 | 同一只虎斑猫的四种旅行装扮 | 蜡笔/厚涂，圆润色块 | 蓝/绿/黄/粉四底 | 俏皮、拟人化 | 四宫格拼贴 | 手机截图 |
| 3 | 穿鲨鱼卫衣的蓬松灰猫 | 粗线简笔＋淡彩，随手涂鸦感 | 灰蓝/米白 | 困倦、不耐烦 | 单只全身，居中 | 手机截图 |
| 4 | 紫发猫耳少女 Q 版立绘 | 干净线稿＋平涂高光，高完成度 | 淡紫/粉/金 | 元气、开心 | 全身立绘，白底 | 小红书水印+账号 |
| 5 | 蜷睡的橘白猫 | 水彩淡彩，大面积留白 | 橘/米白 | 慵懒、佛系「今日不接待」 | 极简留白，书法文案 | 手机截图 |
| 6 | 银发少年抱小猫 | 柔和厚涂，灰蓝格纹衬衫，车内场景 | 灰蓝/暖灰 | 安静、治愈 | 场景+头像排版 | 手机截图，本身含头像框 |

## 两维度定位（沿用 15:47 方法）

- 维度一「画风精细度 × 色调冷暖」：1/4/6 偏精细+冷色，2/5 中等+暖/多彩，3 简笔+中性；6 号是人物组与猫组之间的桥（同时含人物和猫）。
- 维度二「构图繁简 × 情绪收放」：5 最极简留白且内敛，2/4 元素繁复且外放，1/6 居中偏含蓄，3 简笔且摆烂。

## 可复用提示词关键词（按用途）

### 头像方向
- 精细平涂 / 厚涂半身像：`refined cel-shading`, `soft thick-paint portrait`, `clean line art with soft highlights`
- Q 版：`chibi 2-3 head-tall`, `kawaii`, `sparkly`
- 国风水彩：`ink wash`, `watercolor brush strokes`, `negative space`, `hanfu / plum blossom motifs`
- 拟人装扮：`anthropomorphic outfit`, `traveler hat / goggles / scarf`, `pastel color blocks`

### 背景方向
- 冷蓝→暖橙渐变：`cool blue to warm orange gradient`
- 深蓝水下星点（延续现状）：`deep underwater scene`, `glowing jellyfish`, `caustic light rays`, `star particles`, `dark teal`
- 留白居中：`minimal composition`, `large negative space`, `centered subject`, `low-contrast center for text overlay`
- 玻璃拟态兼容：中心区低对比、边缘细节丰富，`muted center, detailed edges`

### 情绪关键词
`gentle / reserved`（1、6）、`playful / mischievous`（2、4）、`sleepy / laid-back`（3、5）

## 注入规则
1. 用户选定风格方向后，只取该方向 2–3 个关键词注入，不要堆砌。
2. 关键词放在「风格 Style」和「色调 Palette」段，不覆盖「主体 Subject」的真猫锚点。
3. 背景类关键词额外检查：中心区是否留白、是否压文字层。
