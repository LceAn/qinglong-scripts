# qinglong-scripts

> 面向青龙面板的定时自动化脚本集合：掘金签到、百度贴吧与百度网盘任务，以及 Google Voice 保号邮件。

[![CI](https://github.com/LceAn/qinglong-scripts/actions/workflows/test.yml/badge.svg)](https://github.com/LceAn/qinglong-scripts/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Node.js 18+](https://img.shields.io/badge/node-18%2B-339933.svg)
![Python 3.9+](https://img.shields.io/badge/python-3.9%2B-3776ab.svg)

[English](README.md) · 简体中文

一组用于青龙面板定时任务运行的 JavaScript 与 Python 脚本。所有脚本只从环境变量读取账号凭据，仓库中不需要保存 Cookie、Token 或邮箱密码。

`await notify.send(options)` 按渠道顺序返回本次结果。最近发起的批次完成后，`notify.getResults()` 提供这批结果的副本。测试使用模拟通道。

## 通知投递

v3 脚本为已启用的通道生成一份事件。两种机器人共享 10 秒期限和 64 KiB 响应上限，HTTP 成功后还要检查 JSON 业务回执。邮件等待完整的多行回复，最多 15 秒，接受前断开记为失败。

每个尝试投递的通道独立返回结果，失败只保留错误类别或数字状态码。超时也可能发生在对方已经收到之后，因此不自动重发。手动重试前请先核对接收端。测试只用本机回环地址和模拟邮件连接。

## 功能特性

- 掘金每日签到（`js/juejin_v3.js`）：检查当天是否已签到、执行签到、参与免费抽奖、签到前后查询积分，并执行“沾喜气”；请求失败时按可配置的次数和间隔重试。
- 掘金通知支持三个渠道：邮件、钉钉（可选 HMAC-SHA256 加签）和企业微信机器人，均可通过环境变量单独关闭。
- 百度贴吧（`python/baidu_tieba.py`）：获取账号关注的贴吧列表并分批签到。
- 百度网盘（`python/baidu_wangpan.py`）：每日签到、每日一题，并查询账号等级与成长值。
- Google Voice（`python/google_voice_auto_sms.py`）：通过 SMTP 向 Google Voice 的短信转发邮箱发送保号邮件，正文来自每日一言，可选钉钉通知发送结果。
- 每个脚本的默认计划都记录在 `cron.yml` 和脚本头部的 `@cron` 注释中；`lib/` 存放共享辅助模块，不会被创建为定时任务。
- 使用 Node 内置测试运行器校验钉钉 URL 签名和 SMTP 报文构造，测试不调用任何外部服务。

## 快速开始

需要 Node.js 18+ 和 Python 3.9+（CI 使用 Node.js 22 与 Python 3.11）。Python 依赖见 `requirements.txt`（`requests>=2.32,<3`）；JavaScript 脚本只使用 Node.js 标准库。

```bash
git clone https://github.com/LceAn/qinglong-scripts.git
cd qinglong-scripts
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
npm test
```

## 使用

### 脚本一览

| 脚本 | 默认计划（`@cron`） | 必要环境变量 |
| --- | --- | --- |
| `js/juejin_v3.js` | `51 9 * * *`（每天 09:51） | `JUEJIN_COOKIE` |
| `python/baidu_tieba.py` | `0 9 * * *`（每天 09:00） | `BAIDU_TIEBA_COOKIE`，未设置时回退到 `BAIDU_COOKIE` |
| `python/baidu_wangpan.py` | `0 8 * * *`（每天 08:00） | `BAIDU_WANGPAN_COOKIE`，未设置时回退到 `BAIDU_COOKIE` |
| `python/google_voice_auto_sms.py` | `0 0 1 */2 *`（每两个月 1 日 00:00） | `GV_SENDER_EMAIL`、`GV_SENDER_PASSWORD`、`GV_RECEIVER_EMAIL` |

导出环境变量后可以在本地直接运行：

```bash
node js/juejin_v3.js
python3 python/baidu_tieba.py
python3 python/baidu_wangpan.py
python3 python/google_voice_auto_sms.py
```

`js/juejin_v2.js` 是保留的历史副本，依赖的 `lib/signIn`、`lib/draw` 和 `lib/getPoint` 已不在仓库中，无法运行，请勿加入计划；新部署请使用 `js/juejin_v3.js`。百度相关脚本在无法导入青龙的 `notify` 模块时，会把通知内容打印到日志代替发送。

### 青龙订阅

```bash
ql repo https://github.com/LceAn/qinglong-scripts.git "js/|python/" "" "lib/"
```

白名单 `js/|python/` 限定只为这两个目录创建任务，黑名单为空，`lib/` 声明为依赖目录，拉取后不会创建定时任务；`cron.yml` 也只是计划示例，不会生成任务。

`@cron` 注释只在首次添加任务时生效，之后修改计划请在青龙面板中编辑。仓库的 [CRON.md](CRON.md) 说明了三种定时配置方式以及 `ql repo` 各参数的含义。

### 配置

掘金脚本与共用通知变量：

| 环境变量 | 用途 |
| --- | --- |
| `JUEJIN_COOKIE` | 掘金请求 Cookie（`js/juejin_v3.js` 必填） |
| `JUEJIN_RETRY_TIMES` | 请求重试次数，默认 `3` |
| `JUEJIN_RETRY_DELAY` | 重试间隔（毫秒），默认 `1000` |
| `JUEJIN_EMAIL_USER` | 掘金邮件通知的发件邮箱 |
| `JUEJIN_EMAIL_PASS` | 邮箱授权码 / 应用专用密码 |
| `JUEJIN_EMAIL_TO` | 收件邮箱，默认与发件邮箱相同 |
| `DD_BOT_TOKEN` | 钉钉机器人 Token，所有脚本共用 |
| `DD_BOT_SECRET` | 钉钉加签密钥（可选） |
| `JUEJIN_WEIXIN_WEBHOOK` | 企业微信机器人 Webhook |
| `JUEJIN_ENABLE_MAIL` | 是否启用掘金邮件通知，默认 `true`，设为 `false` 关闭 |
| `JUEJIN_ENABLE_DINGTALK` | 是否启用掘金钉钉通知，默认 `true` |
| `JUEJIN_ENABLE_WXWORK` | 是否启用掘金企业微信通知，默认 `true` |

Google Voice 脚本：

| 环境变量 | 必填 | 默认值 | 用途 |
| --- | --- | --- | --- |
| `GV_SENDER_EMAIL` | 是 | - | SMTP 发件邮箱 |
| `GV_SENDER_PASSWORD` | 是 | - | 邮箱应用专用密码 |
| `GV_RECEIVER_EMAIL` | 是 | - | Google Voice 短信转发邮箱 |
| `GV_SMTP_SERVER` | 否 | `smtp.gmail.com` | SMTP 主机 |
| `GV_SMTP_PORT` | 否 | `587` | `587` 使用 STARTTLS，`465` 使用 TLS |
| `GV_USE_YAN_YAN` | 否 | `true` | 设为 `false` 时不请求每日一言接口 |
| `GV_YAN_YAN_API` | 否 | `https://v1.hitokoto.cn/` | 每日一言接口地址 |
| `DD_BOT_TOKEN` | 否 | - | 用于发送结果通知的钉钉机器人 Token |
| `DD_BOT_SECRET` | 否 | - | 钉钉加签密钥 |

Google Voice 脚本的更多说明见 [python/google_voice_auto_sms_README.md](python/google_voice_auto_sms_README.md)。

### 安全与来源

- Cookie、机器人 Token 和邮箱授权码必须放在青龙环境变量中，不要粘贴到 Issue、日志截图或配置示例里。
- 自动化接口可能变化、被限流或受各服务条款约束，请自行控制执行频率并确认使用边界。
- 邮箱连接会校验 TLS 证书，日志只打印密码长度，不输出密码原文。Google Voice 脚本在邮件发送失败时返回非零退出码。
- 脚本头部注明了作者：掘金脚本署名“G”，Google Voice 脚本原始作者为 karllee830，后由本仓库优化。仓库整体采用 MIT 许可，但再分发单个脚本前仍请核对其来源与上游条款。

## 项目结构

```
qinglong-scripts/
├── js/
│   ├── juejin_v3.js        # 当前掘金签到脚本
│   ├── juejin_v2.js        # 历史副本，依赖缺失，请勿加入计划
│   └── README.md           # 掘金脚本说明
├── python/
│   ├── baidu_tieba.py
│   ├── baidu_wangpan.py
│   ├── google_voice_auto_sms.py
│   └── google_voice_auto_sms_README.md
├── lib/                    # 共享 JS 模块：notify、邮件、钉钉、企业微信、env、dipLucky、games
├── test/                   # node:test 单元测试
├── cron.yml                # 计划示例映射
├── CRON.md                 # 订阅与定时配置说明
├── package.json
├── requirements.txt
├── CHANGELOG.md
└── ROADMAP.md
```

## 测试

```bash
pip install -r requirements.txt
npm test
find js lib -name '*.js' -print0 | xargs -0 -n1 node --check
python -m compileall -q python
```

`npm test` 执行 `node --test` 运行 `test/` 下的测试，校验钉钉 Webhook URL 签名和原始 SMTP 报文构造，不会调用签到或通知接口。CI 在 Node.js 22 与 Python 3.11 上执行同样的检查。

## 文档

- [CHANGELOG.md](CHANGELOG.md) — 更新日志
- [ROADMAP.md](ROADMAP.md) — 未来更新计划
- [CRON.md](CRON.md) — 订阅命令、定时配置方式和注意事项
- [js/README.md](js/README.md) — 掘金脚本变量与用法
- [python/google_voice_auto_sms_README.md](python/google_voice_auto_sms_README.md) — Google Voice 脚本详细说明

## 许可证

MIT，详见 [LICENSE](LICENSE)。
