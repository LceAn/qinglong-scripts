# 更新日志

本文件记录 qinglong-scripts 的重要变更，格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)。

## [未发布] - 2026-12-31

### 修复

- 每次通知调用独立返回渠道结果。较慢的旧批次不会覆盖新批次，纯文本邮件正文中的特殊字符会转义。

### 新增

- v3 统一构造通知事件和通道结果。机器人校验 HTTP 状态、响应上限与业务回执，SMTP 处理分包、多行、断开和超时，日志不回显服务端内容。

## [未发布] - 2026-08-30

### 新增
- 新增 `CHANGELOG.md` 与 `ROADMAP.md`。
- README 增加文档索引。

### 说明
- 本次为文档整理，脚本与通知逻辑未改动。

## 历史概要

- 2026-08-04 `security: harden notifications and script validation` — 通知发送加固、脚本校验收紧；邮箱连接启用 TLS 校验，日志不再输出应用密码原文。
- 2026-07-28 `docs: standardize README structure` — 标准化 README 结构与脚本索引表。
- 2026-03-11 `refactor: 掘金脚本统一使用 DD_BOT_TOKEN` — 通知 Token 统一。
- 早期：掘金签到 v2（已废弃，保留兼容文件，不再加入默认计划）。
