---
title: "把 Windows 11 改成安静的毛玻璃桌面"
description: "透明任务栏、深色星空壁纸、屏幕正中的极简时钟：一套低风险、可随时撤回的桌面美化方案，以及途中踩过的三个坑。"
pubDate: 2026-12-18
category: "Technology"
tags: ["Windows", "Desktop", "Customization"]
series: "技术手记"
---

桌面是我每天盯得最久的界面，所以它值得花点时间收拾干净。这次的目标很简单：任务栏透明、壁纸沉一点、屏幕正中只留一个时钟。不装主题包、不改系统文件、不牺牲稳定性——那种 Windows 一大更新就白屏的玩法，实在耗不起。

## 先想清楚风险，再动手

美化工具按「侵入程度」大致可以分成四层，越往下越好看，也越容易在系统更新后出问题：

| 层级 | 做法 | 风险 |
| ---- | ---- | ---- |
| L1 | 系统自带设置：深色模式、主题色、壁纸 | 几乎为零 |
| L2 | TranslucentTB、Rainmeter、Windhawk 等独立小工具 | 低，随时能关 |
| L3 | StartAllBack / ExplorerPatcher 这类外壳替换 | 中，大更新前要停用 |
| L4 | 第三方 msstyles 主题、系统文件替换 | 高，更新基本必坏 |

我停在 L2。这一层能拿到八成的视觉效果，却完全不动系统文件，卸载工具就能回到原样。

## 用的三样工具

| 工具 | 作用 |
| ---- | ---- |
| TranslucentTB | 任务栏透明，微软商店免费 |
| Rainmeter | 桌面组件，这里只放一个时钟 |
| Windhawk | 模块化外观平台，每个 mod 可单独开关 |

前两样是这次的主角，Windhawk 装好了但只装了一个开始菜单样式模组，任务栏圆角那步留作以后再说。

## 具体怎么做

### 1. 用系统设置打底

设置 → 个性化 → 颜色：开深色模式，打开「透明效果」。任务栏搜索改成「仅搜索图标」，小组件关掉——搜索框和小组件是玻璃质感最大的破坏者。桌面图标右键取消显示。

### 2. TranslucentTB 让任务栏透明

托盘右键它的图标：Normal 设为 Clear（全透明），Maximised window 设为 Blur（窗口最大化时模糊）。壁纸偏亮、图标看不清时，把 Normal 改成 Blur 就行。

### 3. Rainmeter 放一个居中的时钟

皮肤是我自己写的，只有一个时间、一行日期，白色细体带投影，点击穿透。核心配置如下：

```ini
[Rainmeter]
Update=1000
AccurateText=1
DynamicWindowSize=1

[Variables]
FontFace=Segoe UI Variable Display
TimeColor=255,255,255,240
DateColor=255,255,255,175

[MeasureTime]
Measure=Time
Format=%H:%M

[MeterTime]
Meter=String
MeasureName=MeasureTime
X=310
Y=18
FontSize=104
FontWeight=300
FontColor=#TimeColor#
StringAlign=Center
StringEffect=Shadow
AntiAlias=1
```

位置由 `%APPDATA%\Rainmeter\Rainmeter.ini` 里 `[GlassClock]` 段的 `WindowX` / `WindowY` 决定，我把它设在 1536×864 屏幕的正中（458, 317）。改颜色改 `Variables` 段的 RGBA 值即可。

### 4. 壁纸

从 Unsplash 挑了一张深空星图，深蓝近黑、低对比、没有主体，白色时钟压在上面非常清楚。比起渐变色块，这种有细腻纹理的暗图更耐看。

## 踩过的三个坑

### 坑一：Rainmeter 启动几秒就退出

配置文件里几个 section 之间少了换行，被粘成了 `AlwaysOnTop=0[GlassClock]` 这样一行，解析器直接失败。用正则把 `=数字[` 的地方补上换行后正常。这类问题不会写进日志，只能靠逐行看配置发现。

### 坑二：自动化启动的进程会被回收

从自动化沙箱里 `Start-Process` 启动的 GUI 进程，命令结束后过一会儿就被系统清掉了，表现为「启动了、几秒后就没了」。解决办法是借系统外壳启动：

```powershell
Start-Process explorer.exe '"C:\Program Files\Rainmeter\Rainmeter.exe"'
```

这样父进程是 `explorer.exe`，进程才能常驻。同理也适用于其他需要长期运行的桌面工具。

### 坑三：改了注册表，壁纸却没换

写 `HKCU\Control Panel\Desktop` 的 `Wallpaper` 后重启 explorer，桌面还是默认蓝壁纸——explorer 读的是转存缓存。最后用系统 API 强制刷新才生效：

```python
import ctypes
u = ctypes.windll.user32
u.SystemParametersInfoW(20, 0, wallpaper_path, 1 | 2)
# SPI_SETDESKWALLPAPER, SPIF_UPDATEINIFILE | SPIF_SENDCHANGE
```

顺带一提，`rundll32 user32.dll,UpdatePerUserSystemParameters` 这种做法在很多安全策略下会被拦，不如直接调 API。

## 关于 Windhawk

Windhawk 1.7.3 没有命令行安装模组的接口，模组配置写在 `HKLM`，普通权限改不动，所以这一步只能在图形界面手动点。想加任务栏圆角的话：Mods → 搜索 `Windows 11 Taskbar Styler` → 详情 → 安装。注意透明仍交给 TranslucentTB，别让两个工具同时改任务栏背景。

## 想恢复原样

关掉透明效果和深色模式，重新勾选「显示桌面图标」，退出 TranslucentTB 和 Rainmeter，Windhawk 里禁用模组。整个过程没改系统文件，也不需要系统还原点。

桌面这东西，够用之后就要克制。现在这个状态我挺满意：深色底、一个时钟、任务栏融进壁纸里，剩下的注意力还给正在做的事。
