# Implementation Plan: 番茄时钟 (Pomodoro Timer)

## Phase 1: 基础页面结构 (index.html + style.css)
- [ ] `PLAN-001` 创建 `index.html` — 页面骨架（timer display、controls、stats、history）
- [x] `PLAN-002` 创建 `style.css` — 简约风样式（CSS 变量、三态颜色：工作/休息/完成）
- [ ] `PLAN-003` 创建 `script.js` 基础骨架 — IIFE 或 module 模式

## Phase 2: 核心计时器 (FEAT-001)
- [x] `PLAN-004` 实现 TimerEngine — Date 时间戳差值计算倒计时
- [x] `PLAN-005` 实现 StateMachine — idle → pomodoro → alarm → break → long_break 状态流转
- [x] `PLAN-006` UI 绑定 — 倒计时数字每秒更新
- [x] `PLAN-007` 轮次进度显示（如 2/4）
- [x] `PLAN-008` 自动进入下一阶段（番茄钟 → 短休息 → 番茄钟 → ... → 长休息）

## Phase 3: 播放控制 (FEAT-002)
- [x] `PLAN-009` 开始按钮 — 启动/恢复计时
- [ ] `PLAN-010` 暂停按钮 — 暂停计时，不重置数据
- [ ] `PLAN-011` 停止按钮 — 重置所有数据，回到初始状态
- [ ] `PLAN-012` 按钮状态管理 — 根据计时器状态显示/隐藏/禁用

## Phase 4: 闹铃与通知 (FEAT-003)
- [ ] `PLAN-013` AudioManager — Web Audio API 生成提示音
- [ ] `PLAN-014` 静音按钮 — 切换静音状态，保存到 localStorage
- [ ] `PLAN-015` NotificationManager — 请求授权 + 发送桌面通知
- [ ] `PLAN-016` 视觉提示 — 计时结束时界面颜色切换 + 提示文字

## Phase 5: 计数显示 (FEAT-004)
- [ ] `PLAN-017` 当前轮次进度显示（已完成数/4）
- [ ] `PLAN-018` 累计完成总数显示
- [ ] `PLAN-019` 每完成一个番茄钟自动更新计数（StorageManager）

## Phase 6: 历史记录 (FEAT-005)
- [ ] `PLAN-020` 今日完成数量显示
- [ ] `PLAN-021` 历史记录列表渲染（最近 7 天，日期 + 完成数）
- [ ] `PLAN-022` localStorage 持久化（关闭浏览器不丢失）

## Validation Gates
- [Phase 1] 页面在浏览器中正确渲染，样式符合简约风
- [Phase 2] 25分钟倒计时正常运行，自动切换到5分钟休息，第4次为30分钟
- [Phase 3] 开始/暂停/停止按钮状态正确切换，行为符合预期
- [Phase 4] 闹铃声音正常播放，静音后无声，桌面通知在授权后正常弹出
- [Phase 5] 计数显示正确，localStorage 持久化
- [Phase 6] 历史记录正确显示，跨浏览器会话数据不丢失
