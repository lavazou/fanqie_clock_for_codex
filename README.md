# 番茄时钟 (Pomodoro Timer)

纯前端网页版番茄时钟，零依赖，双击即用。基于番茄工作法：25分钟专注 + 5分钟短休息，每4个番茄钟后30分钟长休息。

## 特性

| 特性 | 描述 | 验证状态 |
|------|------|----------|
| 核心计时 | Date时间戳差值计算，误差不超过1秒 | ✅ test-e2e.js |
| 播放控制 | 开始/暂停/停止，按钮状态自动切换 | ✅ test-e2e.js |
| 闹铃提醒 | Web Audio API 提示音 + 视觉闪烁 + 桌面通知 | ✅ test-e2e.js |
| 静音切换 | 静音状态持久化到 localStorage | ✅ test-e2e.js |
| 计数显示 | 今日完成、累计总数、轮次进度 | ✅ test-e2e.js |
| 历史记录 | 最近7天统计，按任务分组展示 | ✅ test-e2e-feat007.js |
| 自定义时长 | 可调整工作/短休息/长休息时长 | ✅ test-e2e.js |
| 任务标签 | 创建/选择任务，番茄钟关联任务记录 | ✅ test-e2e-feat007.js |

## 快速开始

1. 下载或克隆项目
2. 双击 `index.html` 在浏览器中打开
3. 点击"开始"即可开始第一个番茄钟

无需安装、无需构建、无需网络。

## 文件结构

```
fanqie_clock_for_codex/
├── index.html          # 页面结构 + 入口
├── style.css           # 样式（CSS变量管理主题色）
├── script.js           # 核心逻辑（IIFE模式）
├── test-e2e.js         # Phase 3-7 回归测试（30项）
├── test-e2e-feat007.js # FEAT-007 专项测试（25项）
├── AGENTS.md           # AI 代理工作指引
├── docs/
│   ├── charter.md          # 项目章程
│   ├── tech-stack.md       # 技术栈选型
│   ├── architecture.md     # 架构设计
│   ├── backlog.md          # 功能需求清单
│   ├── implementation-plan.md  # 实施计划
│   ├── review-report.md    # 代码审查报告
│   ├── security-report.md  # 安全审计报告
│   └── test-report.md      # 测试报告
└── CHANGELOG.md        # 版本变更日志
```

## 使用说明

### 基本操作

| 操作 | 效果 |
|------|------|
| 点击"开始" | 启动/继续计时，初始化 AudioContext |
| 点击"暂停" | 暂停计时，保留当前进度 |
| 点击"停止" | 重置所有数据，回到初始状态 |
| 点击"🔔" | 切换静音/取消静音 |
| 点击"⚙️" | 打开设置面板 |

### 设置

点击齿轮图标打开设置面板，可调整：
- 番茄钟时长（1-90分钟，默认25）
- 短休息时长（1-30分钟，默认5）
- 长休息时长（1-60分钟，默认30）

设置自动保存到 localStorage，下次打开自动加载。

### 任务标签

在"当前任务"输入框中输入任务名，按 Enter 或从下拉列表中选择已有任务。完成番茄钟后，该番茄钟会记录到对应任务下。历史记录区按任务分组展示。

### 数据持久化

所有数据（计数、历史、设置、任务）存储在浏览器 localStorage：
- `fanqie_total` — 累计完成数
- `fanqie_history` — 每日完成数 {日期: 数量}
- `fanqie_settings` — 自定义时长设置
- `fanqie_tasks` — 任务列表
- `fanqie_task_history` — 按任务分组的历史记录
- `fanqie_mute` — 静音状态

## 浏览器兼容

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## 技术栈

- 前端：原生 HTML5 + CSS3 (CSS Variables) + Vanilla JavaScript (ES6+)
- 后端：无
- 数据库：localStorage
- 音频：Web Audio API（合成音，无需外部文件）
- 通知：Notification API（需用户授权）

详见 `docs/tech-stack.md`。

## 架构

核心组件：TimerEngine（倒计时）、StateMachine（状态流）、AudioManager（提示音）、NotificationManager（桌面通知）、StorageManager（数据持久化）。

详见 `docs/architecture.md`。

## 测试

```bash
# 回归测试（Phase 3-7）
node test-e2e.js          # 30/30 PASS

# FEAT-007 专项测试
node test-e2e-feat007.js  # 25/25 PASS
```

测试使用 Playwright (headless Chromium) 运行。详见 `docs/test-report.md`。

## 开发流程

本项目遵循严格的开发流程：

```
iterative-dev → code-review → security-audit → test-verify → docs-gen
```

每个功能实现后必须通过代码审查、安全审计和测试验证，才能进入下一阶段。

---

*Created: 2026-06-21 | Last updated: 2026-06-21*
