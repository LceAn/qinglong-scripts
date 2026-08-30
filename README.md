# qinglong-scripts

面向青龙面板的个人自动化脚本集合，包含掘金签到、百度贴吧/网盘任务和 Google Voice 保号邮件。脚本只从环境变量读取账号凭据，不应在仓库中保存 Cookie、Token 或邮箱密码。

## 脚本索引

| 脚本 | 默认计划 | 必要配置 |
| --- | --- | --- |
| `js/juejin_v3.js` | 每天 09:51 | `JUEJIN_COOKIE` |
| `python/baidu_tieba.py` | 每天 09:00 | `BAIDU_TIEBA_COOKIE`，兼容 `BAIDU_COOKIE` |
| `python/baidu_wangpan.py` | 每天 08:00 | `BAIDU_WANGPAN_COOKIE`，兼容 `BAIDU_COOKIE` |
| `python/google_voice_auto_sms.py` | 每两个月 1 日 | `GV_SENDER_EMAIL`、`GV_SENDER_PASSWORD`、`GV_RECEIVER_EMAIL` |

`js/juejin_v2.js` 是旧版兼容文件，依赖已经移除的模块，不再加入默认计划。新部署请使用 v3。

## 青龙订阅

```bash
ql repo https://github.com/LceAn/qinglong-scripts.git "js/|python/" "" "lib/"
```

计划示例保存在 `cron.yml`，订阅和更新方式见 [CRON.md](CRON.md)。实际执行时间应以青龙面板中的任务配置为准。

## 通知配置

| 环境变量 | 用途 |
| --- | --- |
| `DD_BOT_TOKEN` | 钉钉机器人 Token，供所有脚本共用 |
| `DD_BOT_SECRET` | 钉钉加签密钥 |
| `JUEJIN_EMAIL_USER` | 掘金通知发件邮箱 |
| `JUEJIN_EMAIL_PASS` | 邮箱授权码 |
| `JUEJIN_EMAIL_TO` | 收件邮箱，默认与发件邮箱相同 |
| `JUEJIN_WEIXIN_WEBHOOK` | 企业微信机器人 Webhook |
| `JUEJIN_ENABLE_MAIL` | 是否启用掘金邮件通知，默认 `true` |
| `JUEJIN_ENABLE_DINGTALK` | 是否启用掘金钉钉通知，默认 `true` |
| `JUEJIN_ENABLE_WXWORK` | 是否启用掘金企业微信通知，默认 `true` |

Google Voice 脚本还支持 `GV_SMTP_SERVER`、`GV_SMTP_PORT`、`GV_USE_YAN_YAN` 和 `GV_YAN_YAN_API`。邮箱连接启用 TLS 证书校验，日志不会输出应用密码原文。

## 本地验证

需要 Node.js 18+ 和 Python 3.9+：

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
npm test
find js lib -name '*.js' -print0 | xargs -0 -n1 node --check
python -m compileall -q python
```

本地测试不会调用外部签到或通知接口。GitHub Actions 执行相同的语法和单元检查。

## 安全边界

- Cookie、机器人 Token 和邮箱授权码必须放在青龙环境变量中。
- 不要在 Issue、日志截图或配置示例中粘贴真实凭据。
- 自动化接口可能发生变化，也可能受服务条款或频率限制；请控制执行频率并自行确认使用边界。

<!-- repo-readme-standard:v1 -->
## 仓库维护信息

- 项目类型：自动化脚本集合
- 当前状态：维护中
- 可见性：public
- 维护节奏：每月检查外部 API、凭据日志和计划任务
- 相关仓库：未发现功能相同、可直接合并的仓库
- 许可：当前仓库没有根目录 `LICENSE`，再分发前需确认各脚本来源与许可
- 维护边界：归档、删除脚本、历史重写或强制推送需单独确认

---

## 文档

- [CHANGELOG.md](CHANGELOG.md) — 更新日志
- [ROADMAP.md](ROADMAP.md) — 未来更新计划
- [CRON.md](CRON.md) — 订阅与计划任务说明
