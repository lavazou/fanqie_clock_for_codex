# Tech Stack: 番茄时钟 (Pomodoro Timer)

## Decision
- **Frontend**: 原生 HTML5 + CSS3 (CSS Variables) + Vanilla JavaScript (ES6+)
- **Backend**: 无（纯前端，localStorage 持久化）
- **Database**: 无（localStorage 浏览器本地存储）
- **Build Tool**: 无（无需构建工具，直接浏览器运行）
- **Deployment**: 静态文件托管（本地双击 index.html，或 GitHub Pages / Netlify / Vercel）
- **Audio**: Web Audio API（内置，无需外部音频文件）
- **Notifications**: Notification API（浏览器内置桌面通知）
- **Testing**: 手动测试 + 浏览器 DevTools（无需自动化测试框架）

## Rationale
选择原生技术是因为章程明确要求"零外部依赖、无构建工具、单文件分发"。这个项目的核心需求（倒计时、按钮控制、localStorage）全部被现代浏览器原生 API 覆盖，不需要任何框架。React/Vue 等框架会增加 bundle 体积、引入依赖管理，与"双击即用"的目标相悖。原生 JavaScript 也是 LLM 训练数据最丰富的语言，AI 辅助生成代码质量最高。

CSS 变量用于管理简约风主题色，便于后续扩展暗色模式。拆分文件（index.html + style.css + script.js）在维护性和分发便利性之间取得平衡——打包时只需压缩整个文件夹即可。

## Trade-offs Considered
| Stack | AI Fit (2x) | Ecosystem (1.5x) | Learning (1.5x) | Charter Fit (2x) | Ops (1x) | Score |
|-------|--------|-----------|----------|-------------|-----|-------|
| A: 原生 HTML+CSS+JS（拆分文件） | 5 | 5 | 5 | 5 | 5 | 42.5 |
| B: 原生 HTML+CSS+JS（单文件） | 5 | 5 | 5 | 4 | 5 | 40.5 |
| C: 原生 + CSS 变量 + 现代 API | 5 | 5 | 4 | 5 | 5 | 41.0 |

**方案 A 胜出理由：**
- 维护性优于方案 B（拆分文件更易读写和调试）
- 学习曲线优于方案 C（不需要刻意强调"现代 API"——按需使用即可）
- 方案 A 已天然包含 CSS 变量和现代 API 的使用

## Locked Items (Cannot Change Without Charter Amendment)
- 原生 HTML5 + CSS3 + Vanilla JavaScript（无框架）
- 无后端、无数据库
- 无构建工具
- localStorage 作为数据持久化方案

## Rationale for Locking
- 引入任何框架（React/Vue/Svelte）都需要构建工具（Vite/Webpack），违反"零依赖"约束
- 引入后端需要部署服务器，违反"纯前端"约束
- 切换数据库（IndexedDB）虽可行但增加复杂度，localStorage 已满足需求
- 锁定后任何变更都会导致级联重写

## File Structure
```
fanqie_clock/
├── index.html    # 页面结构
├── style.css     # 样式（使用 CSS 变量管理主题色）
├── script.js     # 核心逻辑（计时器、状态管理、Web Audio、Notification API）
├── docs/
│   ├── charter.md
│   ├── backlog.md
│   └── tech-stack.md
├── CLAUDE.md
└── AGENTS.md
```

## Next Step
→ Use `scaffold` skill to set up project structure based on this stack
