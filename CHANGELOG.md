# Changelog

## [v1.1.0] — 2026-06-21

### Added
- **FEAT-006 自定义时长设置** — 设置面板可调整工作/短休息/长休息时长，支持 localStorage 持久化
- **FEAT-007 任务分类标签** — 输入框+datalist 任务选择，番茄钟关联任务，历史记录按任务分组展示

### Changed
- 计时器状态管理重构，支持 pause/resume 精确恢复
- 历史记录渲染优化，按任务分组展示（FEAT-007）

### Fixed
- 设置面板数值验证边界处理
- 任务选择 Enter 键确认支持
- FEAT-007 CSS 暗色主题配色修复为浅色主题

### Security
- 输入内容使用 textContent 转义，防止 XSS（FEAT-007 测试验证）

### Testing
- test-e2e.js: 30/30 PASS（Phase 3-7 回归测试）
- test-e2e-feat007.js: 25/25 PASS（FEAT-007 专项测试）
- 代码审查通过（docs/review-report.md）
- 安全审计通过（docs/security-report.md）

## [v1.0.0] — 2026-06-21

### Added
- **FEAT-001 核心番茄钟计时器** — Date 时间戳差值计算，25分钟工作 + 5分钟短休息 + 30分钟长休息（第4次）
- **FEAT-002 播放控制** — 开始/暂停/停止，按钮状态自动切换
- **FEAT-003 闹铃与通知** — Web Audio API 提示音 + 视觉提示 + Notification API 桌面通知，支持静音切换
- **FEAT-004 计数显示** — 今日完成、累计总数、轮次进度（如 2/4）
- **FEAT-005 历史记录统计** — 今日完成数 + 最近7天历史记录列表，localStorage 持久化

### Architecture
- 零依赖纯前端架构：HTML5 + CSS3 + Vanilla JS
- IIFE 模式封装，无全局变量泄漏
- CSS 变量管理所有主题色
- StateMachine 管理 idle → pomodoro → alarm → break 状态流
