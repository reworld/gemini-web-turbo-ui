# Gemini Web Turbo UI

[简体中文](#简体中文) | [English](#english)

---

## 简体中文

面向 Google Gemini 网页端（`https://gemini.google.com/*`）的轻量级性能与交互优化用户脚本。针对高分辨率屏幕下的渲染卡顿、动画过渡开销与模式切换痛点进行零副作用重构。

### 一键安装

* 前提：先在浏览器中安装 [Tampermonkey](https://www.tampermonkey.net/) 或 [Violentmonkey](https://violentmonkey.github.io/)。
* 点击安装脚本：[gemini-web-turbo-ui.user.js](https://raw.githubusercontent.com/reworld/gemini-web-turbo-ui/main/gemini-web-turbo-ui.user.js)

### 核心特性

1. **零通用通配符开销（无 `*` / `*:not(...)` 污染）**
   * 精确针对 Gemini 的极光背景层（`.nl-canvas`、`.nl-bg-layer`、`.nl-fg-layer`、`.nl-blob`、`.gradient-strip`、`.lm-glow`）、毛玻璃模糊（`backdrop-filter`）与交互容器注入样式，避免 `*:not(...)` 与全局 `0.01ms` 导致大量无关节点触发 CSS 过渡和 `Recalculate Style` 退化。
   * 保留 `.input-gradient.input-gradient-overlay` 容器本身，仅移除其高开销 `filter` 与 `backdrop-filter`，避免输入框遮罩丢失。
2. **补齐残余布局过渡与无限动画保护**
   * 统一以 `0.01ms` + `animation-iteration-count: 1` 定点处理界面壳层、弹窗及 `.input-buttons-wrapper-bottom`（`gap` 过渡）、`.mic-button-container`、`bard-mode-switcher .dropdown-icon` 等组件，避免无限循环空转，同时不干扰 `mat-progress-bar` 等加载进度条。
3. **并发初始化 & 无闪烁默认最高思考等级（High）**
   * `document-start` 阶段并发启动样式注入、扩展菜单注册与路由/水合控制器；水合观测使用 `requestAnimationFrame` 合并回调并逐步将观察范围收窄到 `bard-mode-switcher`。
   * 仅观察 `.cdk-overlay-container` 与 `bard-mode-switcher` 等待菜单节点并支持直接点击预渲染子菜单项；通过 `html[data-gtu-hiding-menu]` 属性零插拔隐藏浮层并恢复输入框焦点。
   * 区分首页发首条消息与从侧栏点开历史会话：在首页手动改为“低 / 中等”并发起新对话时保留你的选择；点开历史会话则重新校验。
4. **首屏无跳动宽屏**
   * `document-start` 阶段通过单 `<style>` 节点合并注入，宽屏默认放宽至 `1120px` 并豁免 Canvas 分栏（`.side-by-side`）与 Generative UI（`.generative-ui`）。

### 扩展菜单开关

点击脚本管理器扩展图标即可随时切换各项功能（配置持久化保存于 `localStorage` 的 `gemini-turbo-polish:prefs:v2`）：

| 菜单项 | 默认状态 | 说明 |
| --- | --- | --- |
| 默认最高思考等级 | 开 | 自动为支持思考等级的模型选择 `高 / High`（跳过 `自動 / Auto`） |
| 去极光与毛玻璃特效 | 开 | 隐藏极光画布与高模糊光晕图层，清除输入框模糊滤镜与弹窗/菜单/拖拽层的 `backdrop-filter` |
| 精简界面过渡动画 | 开 | 定点缩短常见切换/弹窗/输入框过渡动画并关闭平滑滚动 |
| 宽屏显示 | 开 | 放宽对话内容最大宽度至 `1120px`（豁免分栏与 Generative UI） |

### 致谢与协议

* Inspired by [Loongphy's Gemini Enhancement](https://greasyfork.org/scripts/556845-gemini-enhancement)
* 本项目采用 [MIT License](./LICENSE) 开源。

---

## English

A lightweight, low-overhead performance and UX userscript for Google Gemini (`https://gemini.google.com/*`), built with a clean-room architecture to eliminate rendering bottlenecks without hurting Blink style recalculation.

### One-Click Install

* Prerequisite: install [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/).
* Install script: [gemini-web-turbo-ui.user.js](https://raw.githubusercontent.com/reworld/gemini-web-turbo-ui/main/gemini-web-turbo-ui.user.js)

### Key Features

1. **Zero Universal Selector Overhead (No `*` or `*:not(...)` Penalty)**
   * Targets Gemini's aurora layers (`.nl-canvas`, `.nl-bg-layer`, `.nl-fg-layer`, `.nl-blob`, `.gradient-strip`, `.lm-glow`), `backdrop-filter` overlays, and UI containers specifically—avoiding global `*` rules and unintended `transitionstart` floods on thousands of DOM nodes.
   * Preserves `.input-gradient.input-gradient-overlay` while stripping only its expensive `filter` and `backdrop-filter`.
2. **Targeted Transition Cleanup & Infinite Loop Guard**
   * Applies `0.01ms` + `animation-iteration-count: 1` exclusively to UI shells, overlays, and leaked transitions (`.input-buttons-wrapper-bottom`, `.mic-button-container`, `bard-mode-switcher .dropdown-icon`, `[data-test-id="bard-mode-menu-button"]`), leaving progress loaders (`mat-progress-bar`, `mat-spinner`) untouched.
3. **Concurrent Startup & Zero-Flicker Default High Thinking Level**
   * Runs style injection, menu registration, and controller mounting concurrently at `document-start`, coalescing hydration checks via `requestAnimationFrame` and narrowing observation onto `bard-mode-switcher`.
   * Observes only `.cdk-overlay-container` and `bard-mode-switcher`, clicks pre-mounted submenu radio items directly when available, masks overlays via `html[data-gtu-hiding-menu]`, and restores `input-area-v2` focus.
   * Respects manual user overrides (`Low` / `Medium`) across first-prompt navigation from home (`/app` and multi-account `/u/<n>/app` routes) while re-checking when opening existing sidebar conversations.
4. **FOUC-Free Widescreen**
   * Injects a single consolidated `<style>` element at `document-start` to widen conversations (`1120px`) while exempting Canvas split view (`.side-by-side`) and `.generative-ui`.

### Menu Toggles

Toggle any feature anytime from your userscript manager menu (saved under `localStorage` key `gemini-turbo-polish:prefs:v2`):

| Menu Item | Default | Description |
| --- | --- | --- |
| 默认最高思考等级 | ON | Automatically selects `High` thinking level on supported models (skips `Auto`) |
| 去极光与毛玻璃特效 | ON | Hides heavy aurora canvases/blobs and strips blur filters and `backdrop-filter` from overlays/menus/input |
| 精简界面过渡动画 | ON | Minimizes shell/overlay/input transitions and disables smooth scrolling on main scrollers |
| 宽屏显示 | ON | Expands conversation max width to `1120px` (exempts `.side-by-side` & `.generative-ui`) |

### Acknowledgements & License

* Inspired by [Loongphy's Gemini Enhancement](https://greasyfork.org/scripts/556845-gemini-enhancement)
* Licensed under the [MIT License](./LICENSE).
