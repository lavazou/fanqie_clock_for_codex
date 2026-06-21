# Architecture: 番茄时钟 (Pomodoro Timer)

## System Overview
单页应用（SPA），无后端。所有逻辑在浏览器中运行，数据存储在 localStorage。

```
┌─────────────────────────────────────┐
│            index.html               │
│  ┌───────────┬───────────────────┐  │
│  │  Header    │  Timer Display    │  │
│  │  (title,   │  (countdown,      │  │
│  │   mute)    │   progress,       │  │
│  │            │   phase label)    │  │
│  ├────────────┴───────────────────┤  │
│  │       Controls                 │  │
│  │   [开始] [暂停] [停止]         │  │
│  ├────────────────────────────────┤  │
│  │       Stats                    │  │
│  │   Today: N | Total: M | 2/4    │  │
│  ├────────────────────────────────┤  │
│  │       History                  │  │
│  │   [Date] - [Count]             │  │
│  │   ...                          │  │
│  └────────────────────────────────┘  │
└─────────────────────────────────────┘
         │                    │
    Web Audio API      localStorage
    Notification API   (history, count, mute)
```

## Directory Structure
```
fanqie_clock/
├── index.html        # 页面结构 + 入口
├── style.css         # 样式（CSS 变量管理主题色）
├── script.js         # 核心逻辑
├── docs/
│   ├── charter.md
│   ├── tech-stack.md
│   ├── backlog.md
│   ├── architecture.md
│   └── implementation-plan.md
├── .gitignore
├── AGENTS.md
└── CLAUDE.md
```

## Component Details

### Frontend (Single Page)
- **HTML**: 语义化结构，包含 timer display、controls、stats、history 四个区块
- **CSS**: CSS 变量定义简约风配色（工作/休息/完成三态颜色切换）
- **JavaScript**:
  - **TimerEngine**: 基于 Date 时间戳的倒计时核心
  - **StateMachine**: 管理 idle → running → paused → alarm → break → long_break 状态
  - **AudioManager**: Web Audio API 提示音生成 + 静音控制
  - **NotificationManager**: Notification API 桌面通知 + 授权管理
  - **StorageManager**: localStorage 读写（计数、历史记录、静音状态）
  - **UI**: DOM 操作，按钮状态、数字显示、颜色切换

### State Machine
```
idle ──[start]──▶ pomodoro ──[time up]──▶ alarm ──[auto]──▶ short_break
  ▲                  │                       │
  │                  │                       └──▶ alarm ──[auto]──▶ long_break (第4次)
  │                  │
  │                  └──[pause]──▶ paused ──[resume]──▶ pomodoro
  │
  └──[stop/reset]──◀───────────────────────────────────◀
```

## Data Flow
1. 用户点击"开始" → TimerEngine 启动 → UI 每秒更新
2. 计时结束 → AudioManager 播放提示音 + NotificationManager 发送通知 + UI 颜色切换
3. 自动进入休息阶段 → TimerEngine 重置时长 → 继续倒计时
4. 每完成一个番茄钟 → StorageManager 更新计数和历史记录

## Design Decisions
| Decision | Rationale | Alternatives Rejected |
|----------|-----------|----------------------|
| Date 时间戳差值计算 | 不受浏览器后台节流影响 | setInterval 累加（会被节流） |
| 三文件分离（html/css/js） | 可维护性优于单文件 | 单文件 index.html（难以调试和迭代） |
| localStorage 存储 | 零配置，浏览器原生支持 | IndexedDB（过度复杂） |
| Web Audio API 合成音 | 零外部依赖，无需音频文件 | 外部音频文件（需要网络请求） |
| 无框架 | 符合"零依赖、双击即用"约束 | React/Vue（需要构建工具） |
