// ==UserScript==
// @name         Gemini Web Turbo UI
// @namespace    https://github.com/reworld
// @version      2.1.0
// @icon         https://www.google.com/s2/favicons?sz=64&domain=gemini.google.com
// @description  Low-overhead performance & UX polish for Gemini: clears aurora/backdrop blur, eliminates leaked layout transitions, FOUC-free widescreen, and concurrent High thinking level.
// @author       Reo
// @license      MIT
// @homepageURL  https://github.com/reworld/gemini-web-turbo-ui
// @supportURL   https://github.com/reworld/gemini-web-turbo-ui/issues
// @downloadURL  https://raw.githubusercontent.com/reworld/gemini-web-turbo-ui/main/gemini-web-turbo-ui.user.js
// @updateURL    https://raw.githubusercontent.com/reworld/gemini-web-turbo-ui/main/gemini-web-turbo-ui.meta.js
// @match        https://gemini.google.com/*
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @run-at       document-start
// ==/UserScript==

(() => {
    'use strict';

    const STYLE_ELEMENT_ID = 'gemini-turbo-polish-css';
    const HIDE_OVERLAY_ATTR = 'data-gtu-hiding-menu';
    const PREFS_STORAGE_KEY = 'gemini-turbo-polish:prefs:v2';

    const HIDE_OVERLAY_CSS = `
        html[${HIDE_OVERLAY_ATTR}] bard-mode-switcher .cdk-overlay-popover,
        html[${HIDE_OVERLAY_ATTR}] bard-mode-switcher .cdk-overlay-pane,
        html[${HIDE_OVERLAY_ATTR}] .cdk-overlay-pane:has(gem-menu-item) {
            opacity: 0 !important;
            pointer-events: none !important;
        }
    `;

    const FEATURE_DEFS = [
        { id: 'highThinking', label: '默认最高思考等级',   defaultValue: true, isStyle: false },
        { id: 'aurora',       label: '去极光与毛玻璃特效', defaultValue: true, isStyle: true  },
        { id: 'motion',       label: '精简界面过渡动画',   defaultValue: true, isStyle: true  },
        { id: 'wide',         label: '宽屏显示',           defaultValue: true, isStyle: true  },
    ];

    const CSS_MODULES = {
        aurora: `
            .nl-canvas,
            .nl-bg-layer,
            .nl-fg-layer,
            .nl-blob,
            .gradient-strip,
            .lm-glow {
                display: none !important;
                animation: none !important;
                filter: none !important;
            }
            .input-gradient.input-gradient-overlay,
            .input-gradient.input-gradient-overlay::before,
            .input-gradient.input-gradient-overlay::after {
                filter: none !important;
                -webkit-filter: none !important;
            }
            .glass-theme,
            .glass-menu .mat-mdc-menu-panel,
            .glass-menu .submenu-container > gem-menu,
            .glass-menu.cdk-overlay-pane > :not(.submenu-scrim),
            .cdk-overlay-backdrop,
            .cdk-overlay-pane,
            .cdk-overlay-popover,
            .mat-drawer-backdrop,
            .mat-mdc-menu-panel,
            .mat-mdc-dialog-surface,
            .mdc-dialog__surface,
            .image-expansion-dialog-backdrop,
            .shopping-sheet-modal-backdrop,
            .video-trimmer-dialog-backdrop,
            .gem-tooltip.lightbox-glass-tooltip .mat-mdc-tooltip-surface,
            .gem-button-type-translucent,
            .gem-button-type-translucent a,
            .gem-button-type-translucent button,
            .overlay-container.isDraggedOver,
            fulfillment .top-gradient,
            fulfillment .bottom-gradient,
            bard-sidenav,
            top-bar-actions,
            input-container,
            .input-gradient.input-gradient-overlay {
                backdrop-filter: none !important;
                -webkit-backdrop-filter: none !important;
            }
            .glass-theme,
            .glass-menu .mat-mdc-menu-panel,
            .glass-menu .submenu-container > gem-menu {
                background-color: var(--gem-sys-color--surface-container, #1e1f20) !important;
            }
        `,

        motion: `
            html,
            body,
            infinite-scroller,
            chat-window,
            .chat-history-scroll-container {
                scroll-behavior: auto !important;
            }
            main,
            bard-sidenav,
            bard-sidenav-container,
            side-navigation-content,
            .sidenav-with-history-container,
            .mat-drawer,
            .mat-drawer-content,
            .mat-drawer-backdrop,
            .cdk-overlay-pane,
            .cdk-overlay-backdrop,
            .cdk-overlay-popover,
            .glass-theme,
            .mat-mdc-menu-panel,
            .mat-mdc-dialog-surface,
            .mdc-dialog__surface,
            gem-menu,
            gem-menu-item,
            .gemini-sidenav-text,
            .mat-ripple-element,
            chat-window,
            input-container,
            input-area-v2,
            .input-buttons-wrapper-bottom,
            .mic-button-container,
            bard-mode-switcher .dropdown-icon,
            [data-test-id="bard-mode-menu-button"],
            [data-test-id="bard-mode-menu-button"] .mat-mdc-focus-indicator,
            .gem-shimmer-active,
            .gem-shimmer-active::before,
            .avatar_primary_animation {
                animation-duration: 0.01ms !important;
                animation-delay: 0ms !important;
                animation-iteration-count: 1 !important;
                transition-duration: 0.01ms !important;
                transition-delay: 0ms !important;
            }
        `,

        wide: `
            :root {
                --gemini-wide-message-max-width: 1120px;
            }
            main .conversation-container:not(.side-by-side):not(.generative-ui) {
                max-width: var(--gemini-wide-message-max-width) !important;
                width: min(100%, var(--gemini-wide-message-max-width)) !important;
            }
            main .conversation-container:not(.side-by-side):not(.generative-ui) > user-query,
            main .conversation-container:not(.side-by-side):not(.generative-ui) > model-response {
                max-width: 100% !important;
                width: 100% !important;
                box-sizing: border-box !important;
            }
        `,
    };

    // ==================== Preferences Store ====================
    function loadPreferences() {
        const result = {};
        for (const def of FEATURE_DEFS) {
            result[def.id] = def.defaultValue;
        }
        try {
            const raw = localStorage.getItem(PREFS_STORAGE_KEY);
            if (!raw) return result;
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') {
                for (const def of FEATURE_DEFS) {
                    if (typeof parsed[def.id] === 'boolean') {
                        result[def.id] = parsed[def.id];
                    }
                }
            }
        } catch {
            /* ignore storage read errors */
        }
        return result;
    }

    function savePreferences(prefs) {
        try {
            localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
        } catch {
            /* ignore storage write errors */
        }
    }

    const prefs = loadPreferences();

    // ==================== Consolidated Stylesheet Manager ====================
    let sharedStyleEl = null;

    function buildCombinedCss() {
        const chunks = [];
        for (const def of FEATURE_DEFS) {
            if (def.isStyle && prefs[def.id]) {
                chunks.push(CSS_MODULES[def.id]);
            }
        }
        if (prefs.highThinking) {
            chunks.push(HIDE_OVERLAY_CSS);
        }
        return chunks.join('\n');
    }

    function renderStyles() {
        const css = buildCombinedCss();
        const host = document.head || document.documentElement;
        if (!host) return false;

        if (!css) {
            if (sharedStyleEl && sharedStyleEl.parentNode) {
                sharedStyleEl.parentNode.removeChild(sharedStyleEl);
            }
            sharedStyleEl = null;
            return true;
        }

        if (!sharedStyleEl || !sharedStyleEl.isConnected) {
            sharedStyleEl = document.getElementById(STYLE_ELEMENT_ID) || document.createElement('style');
            sharedStyleEl.id = STYLE_ELEMENT_ID;
        }
        if (sharedStyleEl.textContent !== css) {
            sharedStyleEl.textContent = css;
        }
        if (sharedStyleEl.parentNode !== host) {
            host.appendChild(sharedStyleEl);
        }
        return true;
    }

    // ==================== DOM Utilities ====================
    function isElementVisible(el) {
        return !!(el && el.isConnected && el.getClientRects().length > 0);
    }

    function waitForDomCondition(
        predicate,
        roots = document.body,
        timeoutMs = 600,
        observerOptions = { childList: true, subtree: true }
    ) {
        const initial = predicate();
        if (initial !== null && initial !== undefined) return Promise.resolve(initial);
        const targetRoots = (Array.isArray(roots) ? roots : [roots]).filter(el => el && el.isConnected);
        if (!targetRoots.length) return Promise.resolve(null);

        return new Promise((resolve) => {
            let settled = false;
            const done = (val) => {
                if (settled) return;
                settled = true;
                observer.disconnect();
                clearTimeout(timer);
                resolve(val);
            };
            const observer = new MutationObserver(() => {
                const hit = predicate();
                if (hit !== null && hit !== undefined) done(hit);
            });
            for (const target of targetRoots) {
                observer.observe(target, observerOptions);
            }
            const timer = setTimeout(() => done(predicate() ?? null), timeoutMs);
        });
    }

    const nextTick = (ms = 20) => new Promise(resolve => setTimeout(resolve, ms));

    // ==================== High Thinking Level Controller ====================
    const MODE_BUTTON_SELECTOR = '[data-test-id="bard-mode-menu-button"]';
    const THINKING_ITEM_TEXT_RE = /^(?:低|中|中等|高)(?:\s|$)|^(?:Low|Medium|High)\b/i;
    const HIGH_OPTION_TEXT_RE = /^(?:高)(?:\s|$)|^High\b/i;
    const AUTO_MODE_RE = /^(?:自動|自动|Auto)$/i;
    const HOME_PATH_RE = /^(?:\/u\/\d+)?(?:\/app)?$/;
    const CHAT_PATH_RE = /^(?:\/u\/\d+)?\/app\/[^/]+$/;

    class ThinkingLevelController {
        constructor() {
            this.busy = false;
            this.manualOverride = false;
            this.unsupportedLabel = null;
            this.verifiedHighKey = null;
            this.lastSubmenuId = null;
            this.lastHref = location.href;
            this.lastChatLinkClickAt = 0;
            this.pendingTimer = null;
        }

        schedule(delayMs = 150) {
            if (this.pendingTimer) clearTimeout(this.pendingTimer);
            this.pendingTimer = setTimeout(() => {
                this.pendingTimer = null;
                this.ensureHigh();
            }, delayMs);
        }

        resetOverride() {
            this.manualOverride = false;
            this.unsupportedLabel = null;
            this.verifiedHighKey = null;
        }

        isAlreadyHigh(btn) {
            const sec = (btn.querySelector('.picker-secondary-text')?.textContent || '').trim();
            if (/^(?:高|High)$/i.test(sec)) return true;

            const aria = btn.getAttribute('aria-label') || '';
            if (/(?:^|[\s「（(:/\-])(?:高|High)(?:$|[\s」）):/\-])/i.test(aria)) return true;

            const text = (btn.textContent || '').trim().replace(/\s+/g, ' ');
            return /(?:高|\bHigh)$/i.test(text);
        }

        isMenuOpen() {
            const items = document.querySelectorAll(
                'bard-mode-switcher gem-menu-item, .cdk-overlay-pane [role="menu"], .cdk-overlay-pane gem-menu-item'
            );
            for (const el of items) {
                if (isElementVisible(el)) return true;
            }
            return false;
        }

        closeMenu(btn) {
            if (!this.isMenuOpen()) return;
            const popoverItems = document.querySelectorAll('bard-mode-switcher gem-menu-item');
            let inSwitcherPopover = false;
            for (const el of popoverItems) {
                if (isElementVisible(el)) {
                    inSwitcherPopover = true;
                    break;
                }
            }
            if (!inSwitcherPopover) {
                const backdrop = document.querySelector('.cdk-overlay-backdrop');
                if (isElementVisible(backdrop)) {
                    backdrop.click();
                    return;
                }
            }
            if (btn && btn.isConnected) btn.click();
        }

        findHighOption(subMenu) {
            if (!subMenu) return null;
            const options = Array.from(
                subMenu.querySelectorAll('gem-menu-item[role="menuitemradio"]:not([aria-disabled="true"])')
            );
            if (!options.length) return null;
            return options.find(el => HIGH_OPTION_TEXT_RE.test((el.textContent || '').trim())) || options[options.length - 1];
        }

        async ensureHigh() {
            if (!prefs.highThinking || this.busy || this.manualOverride) return;

            const btn = document.querySelector(MODE_BUTTON_SELECTOR);
            if (!btn || btn.disabled || btn.getAttribute('aria-disabled') === 'true') return;

            const label = (btn.textContent || '').trim().replace(/\s+/g, ' ');
            const stateKey = `${this.extractPath(location.href)}::${label}`;
            if (
                !label ||
                this.isAlreadyHigh(btn) ||
                AUTO_MODE_RE.test(label) ||
                label === this.unsupportedLabel ||
                this.verifiedHighKey === stateKey
            ) {
                return;
            }
            if (this.isMenuOpen()) return;

            this.busy = true;
            const activeBefore = document.activeElement;
            const restoreFocus = !!(activeBefore && activeBefore.closest && activeBefore.closest('input-area-v2'));

            if (!sharedStyleEl || !sharedStyleEl.isConnected) {
                renderStyles();
            }
            document.documentElement.setAttribute(HIDE_OVERLAY_ATTR, '');

            const getMenuRoots = () => {
                const roots = [
                    document.querySelector('.cdk-overlay-container'),
                    document.querySelector('bard-mode-switcher'),
                ].filter(Boolean);
                return roots.length ? roots : [document.body];
            };

            try {
                const openedAt = performance.now();
                btn.click();

                // 仅观察浮层容器与模式切换器子节点，避免全量监听 document.body 属性变动
                const tlItem = await waitForDomCondition(() => {
                    const item = document.querySelector('gem-menu-item[value="thinking_level"]');
                    if (item) return item;
                    if (this.isMenuOpen() && performance.now() - openedAt > 120) return false;
                    return null;
                }, getMenuRoots(), 350, { childList: true, subtree: true });

                if (!tlItem || tlItem === false || tlItem.getAttribute('aria-disabled') === 'true') {
                    this.unsupportedLabel = label;
                    this.closeMenu(btn);
                    await nextTick(20);
                    return;
                }

                const ctrlId = tlItem.getAttribute('aria-controls');
                if (ctrlId) this.lastSubmenuId = ctrlId;
                let subMenu = ctrlId ? document.getElementById(ctrlId) : null;
                let highOpt = this.findHighOption(subMenu);

                // Gemini 在打开主菜单时常已预挂载子菜单选项；仅在未直接找到选项时才触发子菜单展开
                if (!highOpt) {
                    tlItem.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
                    tlItem.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
                    if (tlItem.getAttribute('aria-expanded') !== 'true') {
                        tlItem.click();
                    }
                    highOpt = await waitForDomCondition(() => {
                        const id = tlItem.getAttribute('aria-controls');
                        if (id) this.lastSubmenuId = id;
                        subMenu = id ? document.getElementById(id) : null;
                        return this.findHighOption(subMenu);
                    }, [...getMenuRoots(), tlItem], 500, {
                        childList: true,
                        subtree: true,
                        attributes: true,
                        attributeFilter: ['aria-controls', 'aria-expanded', 'aria-disabled'],
                    });
                }

                if (highOpt) {
                    if (highOpt.getAttribute('aria-checked') !== 'true') {
                        highOpt.click();
                        // Angular/CDK radio 提交需要至少一个渲染帧/20ms 窗口，仅在发生点击切换时等待
                        await nextTick(20);
                    }
                    this.verifiedHighKey = stateKey;
                }

                this.closeMenu(btn);
            } catch {
                this.closeMenu(btn);
            } finally {
                document.documentElement.removeAttribute(HIDE_OVERLAY_ATTR);
                if (restoreFocus && activeBefore && activeBefore.isConnected) {
                    activeBefore.focus({ preventScroll: true });
                }
                this.busy = false;
            }
        }

        handleUrlChange(delayMs = 200) {
            if (location.href === this.lastHref) return;
            const prevPath = this.extractPath(this.lastHref);
            const nextPath = this.extractPath(location.href);
            this.lastHref = location.href;

            // 仅当用户在首页手动调整过思考等级且通过发送首条消息进入 /app/<id> 时保留选择；
            // 从侧栏点击打开历史会话，或未手动覆盖时，均重置状态并按新会话重新校验
            const isSidebarChatClick = (performance.now() - this.lastChatLinkClickAt) < 2000;
            const preserveHomeOverride =
                this.manualOverride &&
                !isSidebarChatClick &&
                HOME_PATH_RE.test(prevPath) &&
                CHAT_PATH_RE.test(nextPath);

            if (!preserveHomeOverride) {
                this.resetOverride();
                this.schedule(delayMs);
            }
        }

        extractPath(href) {
            try {
                return new URL(href).pathname.replace(/\/+$/, '');
            } catch {
                return '';
            }
        }

        mount() {
            const tryHydrate = () => {
                const btn = document.querySelector(MODE_BUTTON_SELECTOR);
                if (btn && (btn.textContent || '').trim()) {
                    this.schedule(0);
                    return true;
                }
                return false;
            };

            const observeRoot = document.body || document.documentElement || document;
            if (!tryHydrate() && observeRoot) {
                // 使用 rAF 合并水合检查（替代 120ms 固定节流），随 DOM 就绪逐步将观察范围收窄到 switcher
                let rafId = 0;
                let observedTarget = observeRoot;
                const hydrateMo = new MutationObserver(() => {
                    if (rafId) return;
                    rafId = requestAnimationFrame(() => {
                        rafId = 0;
                        if (tryHydrate()) {
                            hydrateMo.disconnect();
                            return;
                        }
                        const switcher = document.querySelector('bard-mode-switcher');
                        if (switcher && observedTarget !== switcher) {
                            observedTarget = switcher;
                            hydrateMo.disconnect();
                            hydrateMo.observe(switcher, { childList: true, subtree: true, characterData: true });
                        } else if (!switcher && document.body && observedTarget !== document.body) {
                            observedTarget = document.body;
                            hydrateMo.disconnect();
                            hydrateMo.observe(document.body, { childList: true, subtree: true });
                        } else if (!switcher && !document.body && document.documentElement && observedTarget === document) {
                            observedTarget = document.documentElement;
                            hydrateMo.disconnect();
                            hydrateMo.observe(document.documentElement, { childList: true, subtree: true });
                        }
                    });
                });
                hydrateMo.observe(observeRoot, { childList: true, subtree: true });
                setTimeout(() => {
                    if (rafId) cancelAnimationFrame(rafId);
                    hydrateMo.disconnect();
                }, 30000);
            }

            const hasNavigationApi = !!(window.navigation && typeof window.navigation.addEventListener === 'function');

            document.addEventListener('click', (e) => {
                if (!e.isTrusted || !(e.target instanceof Element)) return;

                if (e.target.closest('a[href*="/app/"]')) {
                    this.lastChatLinkClickAt = performance.now();
                }

                const menuItem = e.target.closest('gem-menu-item');
                if (menuItem) {
                    if (menuItem.hasAttribute('data-mode-id')) {
                        this.resetOverride();
                        this.schedule(80);
                        return;
                    }
                    if (menuItem.getAttribute('role') === 'menuitemradio') {
                        const text = (menuItem.textContent || '').trim();
                        const inThinkingMenu =
                            (this.lastSubmenuId && menuItem.closest(`#${CSS.escape(this.lastSubmenuId)}`)) ||
                            THINKING_ITEM_TEXT_RE.test(text);
                        if (inThinkingMenu) {
                            this.manualOverride = !HIGH_OPTION_TEXT_RE.test(text);
                            this.verifiedHighKey = this.manualOverride ? null : this.verifiedHighKey;
                            return;
                        }
                    }
                }

                if (!hasNavigationApi) {
                    setTimeout(() => this.handleUrlChange(80), 200);
                }
            }, true);

            if (hasNavigationApi) {
                window.navigation.addEventListener('navigatesuccess', () => this.handleUrlChange(60));
            }
            window.addEventListener('popstate', () => this.handleUrlChange(100));
        }
    }

    // ==================== Menu Registration ====================
    const controller = new ThinkingLevelController();
    const menuIds = [];

    function refreshMenuCommands() {
        if (typeof GM_registerMenuCommand !== 'function') return;
        const canUnregister = typeof GM_unregisterMenuCommand === 'function';
        if (canUnregister) {
            while (menuIds.length) GM_unregisterMenuCommand(menuIds.pop());
        } else if (menuIds.length) {
            return;
        }

        for (const def of FEATURE_DEFS) {
            const title = canUnregister ? `${def.label}：${prefs[def.id] ? '开' : '关'}` : `切换：${def.label}`;
            menuIds.push(
                GM_registerMenuCommand(title, () => {
                    prefs[def.id] = !prefs[def.id];
                    savePreferences(prefs);
                    if (def.isStyle) {
                        renderStyles();
                    } else if (def.id === 'highThinking' && prefs.highThinking) {
                        controller.resetOverride();
                        controller.ensureHigh();
                    }
                    refreshMenuCommands();
                })
            );
        }
    }

    // ==================== Bootstrap ====================
    function bootstrap() {
        // 样式注入、扩展菜单注册与控制器挂载在 document-start 并发启动，不再阻塞等待 DOMContentLoaded
        renderStyles();
        refreshMenuCommands();
        controller.mount();

        let headObserver = null;
        if (!document.head) {
            headObserver = new MutationObserver(() => {
                if (document.head) {
                    renderStyles();
                    headObserver.disconnect();
                    headObserver = null;
                }
            });
            headObserver.observe(document, { childList: true, subtree: true });
        }

        const ensureStyleAfterDomReady = () => {
            if (headObserver) {
                headObserver.disconnect();
                headObserver = null;
            }
            if (!sharedStyleEl || !sharedStyleEl.isConnected) {
                renderStyles();
            }
        };

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', ensureStyleAfterDomReady, { once: true });
        } else {
            ensureStyleAfterDomReady();
        }
    }

    bootstrap();
})();
