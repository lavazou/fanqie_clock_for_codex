# ADR-001: 使用 Date 时间戳差值而非 setInterval 累加

## Status
Accepted

## Context
浏览器后台标签页会被节流（Page Visibility API / Timer Throttling），setInterval 在后台可能每 1 秒才执行一次甚至暂停，导致计时累积误差。

## Decision
使用 Date.now() 记录开始时间戳，每帧通过 Date.now() - startTime 计算已过去的时间。无论浏览器是否节流，下一次执行时都能正确校准。

## Alternatives Rejected
- **setInterval 累加**：每次 +1 秒，在后台标签页会被节流，累积误差可达数分钟
- **Web Workers**：可避免节流但增加复杂度，且需要额外文件
- **requestAnimationFrame**：仅在页面可见时触发，后台页面不会执行

## Consequences
- 正面：计时准确，不受后台节流影响
- 负面：需要保存剩余时间和结束时间戳来支持暂停/恢复

## Verification
test-e2e.js 中 "After 3s shows 24:57" 和 "Countdown from custom 1min" 测试通过，验证计时准确性。
