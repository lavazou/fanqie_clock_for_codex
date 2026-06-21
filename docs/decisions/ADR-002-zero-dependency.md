# ADR-002: 纯前端零依赖架构

## Status
Accepted

## Context
目标用户需要零安装成本、零配置、即开即用的番茄时钟。需要能在无网络环境下运行，且数据不需要云端同步。

## Decision
采用纯前端架构：HTML5 + CSS3 + Vanilla JavaScript，三文件分离（index.html / style.css / script.js），数据存储在浏览器 localStorage，无后端依赖。

## Alternatives Rejected
- **React/Vue + 构建工具**：需要 Node.js 环境和构建流程，用户无法双击即用
- **IndexedDB**：支持更大数据量但 API 复杂，本项目数据量极小（计数+历史记录），localStorage 足够
- **外部音频文件**：需要网络请求或额外文件分发，Web Audio API 合成音零依赖
- **单文件 index.html**：CSS 和 JS 内嵌到 HTML 中难以调试和迭代

## Consequences
- 正面：双击即用、零安装、零网络依赖、单文件夹即可分发
- 负面：数据仅限于单浏览器单设备，不支持多端同步
- 负面：仅支持现代浏览器（Chrome 90+, Firefox 88+, Safari 14+, Edge 90+）

## Verification
项目可在无网络环境下打开 index.html 正常运行，所有功能通过 Playwright 自动化测试验证。
