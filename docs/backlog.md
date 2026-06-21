## Feature Backlog

### P0 — MVP (Must Ship)
- [ ] `FEAT-001` 核心番茄钟计时器
  - User story: As a user, I want to start a 25-minute countdown timer so that I can focus on a task
  - Acceptance criteria:
    - 点击"开始"按钮后，显示 25:00 倒计时并每秒递减
    - 倒计时基于 Date 时间戳计算，误差不超过 1 秒
    - 倒计时结束时触发闹铃声音（Web Audio API）
    - 闹铃结束后自动进入 5 分钟休息倒计时
    - 第 4 个番茄钟后的休息为 30 分钟
    - 显示当前轮次进度（如 2/4）
  - Dependencies: none

- [ ] `FEAT-002` 播放控制（开始/暂停/停止）
  - User story: As a user, I want to pause/resume/stop the timer so that I can control my workflow
  - Acceptance criteria:
    - 点击"暂停"：计时器停止，显示当前剩余时间不变，不重置数据
    - 点击"开始"（暂停状态）：从暂停位置继续倒计时
    - 点击"停止"：重置所有数据（轮次归零、时间重置），回到初始状态
    - 按钮状态随计时器状态正确切换（运行中显示"暂停+停止"，暂停时显示"开始+停止"，停止时只显示"开始"）
  - Dependencies: FEAT-001

- [ ] `FEAT-003` 闹铃提醒与静音控制
  - User story: As a user, I want an audible alert when a timer ends, with the option to mute, plus visual feedback and optional desktop notification
  - Acceptance criteria:
    - 使用 Web Audio API 生成提示音（非外部音频文件）
    - 提供静音/取消静音切换按钮，状态保存到 localStorage
    - AudioContext 在用户首次交互（点击"开始"）时初始化
    - 计时结束时触发视觉提示：界面颜色切换 + 提示文字（如"番茄钟完成！"）
    - 首次运行时请求 Notification API 授权，拒绝时优雅降级（仅视觉提示）
    - 静音模式下：声音不播放，但视觉提示和桌面通知仍正常触发
    - 非静音模式：声音 + 视觉 + 通知同时触发
  - Dependencies: none

- [ ] `FEAT-004` 计数显示
  - User story: As a user, I want to see how many pomodoros I've completed so that I can track my progress
  - Acceptance criteria:
    - 显示当前轮次中已完成的番茄钟数量（如 2/4）
    - 显示累计完成的番茄钟总数
    - 每完成一个番茄钟，计数自动更新
  - Dependencies: FEAT-001

- [ ] `FEAT-005` 历史记录统计
  - User story: As a user, I want to see my daily pomodoro completion history so that I can review my productivity over time
  - Acceptance criteria:
    - 显示今日已完成番茄钟数量
    - 显示历史记录列表（日期 + 完成数量），至少保留最近 7 天
    - 数据持久化到 localStorage，关闭浏览器后不丢失
  - Dependencies: FEAT-004

### P1 — Should Have (Next Release)
- [x] `FEAT-006` 自定义时长设置
  - User story: As a user, I want to customize the pomodoro, short break, and long break durations
  - Acceptance criteria:
    - 提供设置面板，可调整工作时长、短休息时长、长休息时长
    - 自定义值保存在 localStorage 中

- [ ] `FEAT-007` 任务分类标签
  - User story: As a user, I want to categorize my pomodoros by task so that I can see time spent per task
  - Acceptance criteria:
    - 可创建任务标签，番茄钟关联到指定任务
    - 历史记录按任务分组展示

### P2 — Nice to Have (Future)
- [ ] `FEAT-008` 导出统计报表（CSV/图片）
- [ ] `FEAT-009` 浏览器通知提醒（桌面端通知）
- [ ] `FEAT-010` 移动端响应式优化
