# 番茄时钟 Project Rules

## Project Overview
纯前端网页版番茄时钟：原生 HTML5 + CSS3 + Vanilla JavaScript，零依赖，双击即用。
核心功能：25分钟番茄钟 + 5分钟短休息 + 第4次休息30分钟，开始/暂停/停止控制，Web Audio 闹铃，计数显示，历史记录统计（localStorage）。

## Tech Stack (Locked — see docs/tech-stack.md)
- Frontend: 原生 HTML5 + CSS3 (CSS Variables) + Vanilla JavaScript (ES6+)
- Backend: 无
- Database: localStorage

## Rules
1. 零外部依赖 — 不使用任何第三方库或 CDN
2. 无构建工具 — 直接浏览器运行，无需编译
3. 倒计时必须准确 — 使用 Date 时间戳差值计算，禁止 setInterval 累加
4. 一个功能一个 commit — 不要合并多个功能到一个提交
5. 修改代码前必读 `docs/implementation-plan.md`
6. CSS 变量管理所有主题色，禁止硬编码颜色值（除 transparent/inherit 外）

## Hard Stop — 禁止绕过流程
1. **禁止跳过 iterative-dev 写实现代码** — 当任务涉及实现 backlog 中的功能时，必须调用 `iterative-dev` skill，禁止自行直接编写功能代码
2. **禁止跳过验证 gate** — 每个功能实现后必须经过 `code-review` → `security-audit` → `test-verify` 流程，不得省略
3. **禁止静默推进 phase** — 声称某个 phase "完成"之前，必须先验证该 phase 的 validation gate（见 implementation-plan.md）
4. **如果你发现自己正在直接写功能代码，停下来** — 退后一步，检查当前项目阶段，调用 skill-router 路由

## Evidence Requirements
- 每次声称"完成"必须提供浏览器运行截图或功能描述证据
- 每次 commit 前必须验证 `index.html` 在浏览器中可正常打开

## Session Rules
- 一次实现一个功能（参照 implementation-plan.md）
- 每次会话开始必读 implementation-plan.md
- 每个子阶段完成后 commit 并报告进度

## Default Behavior: skill-router is the entry point

When the user makes ANY development-related request, ALWAYS run the `skill-router` skill FIRST to determine which skill should be invoked.

### Routing Rules

1. **Parse the user's intent** → What do they want to do?
2. **Check project state** → What phase is the project in? Look for:
   - `docs/charter.md` (Phase 1+)
   - `docs/tech-stack.md` (Phase 2+)
   - `AGENTS.md` / `docs/architecture.md` (Phase 3+)
   - `docs/backlog.md` (Phase 3 active)
   - Git diff, review/security/test reports (Phases 4-7)
   - `README.md` recency (Phase 8)
   - Deployment status (Phase 9)
3. **Route to the correct skill** → Recommend skill + reason + wait for confirmation
4. **Do NOT auto-execute** → Always ask "Ready to proceed?" before invoking

### When to skip skill-router

- User explicitly names a skill: "Run code-review" → invoke code-review directly
- User says "skip router" or "direct to X" → go directly
- Non-development requests (general questions, file operations) → handle normally

### Safety Rules

- If user asks for a phase far ahead of current state (e.g., "deploy" when no project exists), WARN them and show the path from current phase to their goal
- Never skip gates: code-review must pass before security-audit, test-verify must pass before docs-gen
- After any skill completes, stop and report. Do NOT chain to the next skill without user confirmation

### Available Skills (12 core)

| Skill | When to Use |
|-------|-------------|
| `skill-router` | Default entry point — route any request |
| `project-init` | New project or feature idea |
| `tech-stack` | Choose technology stack |
| `scaffold` | Set up project structure |
| `iterative-dev` | Implement features one at a time |
| `code-review` | Review code changes |
| `security-audit` | Security analysis |
| `test-verify` | Run and verify tests |
| `docs-gen` | Generate documentation |
| `deploy-release` | Deploy and release |
| `ops-iterate` | Monitor, feedback, improve |
| `context-manager` | Manage persistent context |

### Auxiliary Skills (on-ramps)

| Skill | When to Use |
|-------|-------------|
| `agent-constitution` | Write/update AI behavior rules |
| `bug-diagnose` | Debug issues |
| `triage` | Prioritize open issues |
| `session-handoff` | Save context between sessions |
| `session-compact` | Compress long session context |
| `evidence-checker` | Verify completion claims |
| `learning-path` | Learn concepts needed for current phase |
