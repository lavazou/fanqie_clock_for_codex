# API Reference: 番茄时钟

> Generated from code reality — verified against `script.js` and test reports.

## Entry Point

`index.html` — loads `style.css` then `script.js`. No build step, no CDN.

## JavaScript API

The application exposes a single global object: `window.Timer`

### Timer Object

| Property/Method | Type | Description |
|-----------------|------|-------------|
| `Timer.state` | string | Current state: `idle`, `pomodoro`, `short_break`, `long_break`, `pause`, `alarm` |
| `Timer.remaining` | number | Remaining seconds in current phase |
| `Timer.round` | number | Current round (1-4) |
| `Timer.selectedTask` | string | Currently selected task name |
| `Timer.start()` | method | Start or resume timer |
| `Timer.pause()` | method | Pause current countdown |
| `Timer.stop()` | method | Reset all data, return to idle |
| `Timer.toggleMute()` | method | Toggle audio mute state |
| `Timer.openSettings()` | method | Open settings overlay |
| `Timer.closeSettings()` | method | Close settings overlay |
| `Timer.saveSettings()` | method | Save and apply custom durations |
| `Timer.resetSettings()` | method | Restore default durations (25/5/30 min) |
| `Timer.selectTask(name)` | method | Select a task by name |
| `Timer.clearTask()` | method | Clear current task selection |

### StorageManager (internal)

| Method | Description |
|--------|-------------|
| `getMuted()` / `setMuted(val)` | Read/write mute state (`fanqie_mute`) |
| `getTotal()` / `incrementTotal()` / `resetTotal()` | Manage total count (`fanqie_total`) |
| `getHistory()` / `saveHistory(history)` | Read/write daily history (`fanqie_history`) |
| `addPomodoroToday()` | Increment today's count, returns updated history |
| `getTodayCount()` | Get today's pomodoro count |
| `getSettings()` / `saveSettings(s)` / `resetSettings()` | Manage custom durations (`fanqie_settings`) |
| `getTasks()` / `saveTasks(tasks)` / `addTask(name)` / `removeTask(name)` | Task list management (`fanqie_tasks`) |
| `getTaskHistory()` / `saveTaskHistory(th)` | Per-task history (`fanqie_task_history`) |
| `addPomodoroToTask(taskName)` | Record a pomodoro for a specific task |
| `todayKey()` | Returns current date as `YYYY-MM-DD` |

### State Transitions

```
idle ──start──▶ pomodoro ──time up──▶ alarm ──auto──▶ short_break
  ▲                │                      │
  │                │                      └──▶ alarm ──auto──▶ long_break (round 4)
  │                │
  │                └──pause──▶ paused ──resume──▶ pomodoro
  │
  └──stop/reset──◀──────────────────────────────◀
```

## CSS Custom Properties

| Variable | Default | Purpose |
|----------|---------|---------|
| `--color-bg` | `#f5f5f5` | Page background |
| `--color-surface` | `#ffffff` | Card/container background |
| `--color-text` | `#222222` | Primary text color |
| `--color-text-secondary` | `#888888` | Secondary text color |
| `--color-border` | `#e0e0e0` | Border/divider color |
| `--color-pomodoro` | `#e74c3c` | Work phase accent |
| `--color-short-break` | `#2ecc71` | Short break accent |
| `--color-long-break` | `#3498db` | Long break accent |
| `--color-active` | dynamic | Current phase color (JS updated) |

## localStorage Keys

| Key | Type | Format |
|-----|------|--------|
| `fanqie_mute` | string | `"true"` or `"false"` |
| `fanqie_total` | string | Integer as string |
| `fanqie_history` | string | JSON: `{ "YYYY-MM-DD": number }` |
| `fanqie_settings` | string | JSON: `{ pomodoro: seconds, shortBreak: seconds, longBreak: seconds }` |
| `fanqie_tasks` | string | JSON: `["Task A", "Task B"]` |
| `fanqie_task_history` | string | JSON: `{ "Task A": { "YYYY-MM-DD": number } }` |
