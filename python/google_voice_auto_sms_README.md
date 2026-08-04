# Google Voice 保号邮件

`google_voice_auto_sms.py` 通过 SMTP 向 Google Voice 的短信转发邮箱发送一条短消息，并可将结果通知到钉钉。默认消息来自一言 API；接口不可用或被禁用时使用本地生成内容。

## 配置

| 环境变量 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `GV_SENDER_EMAIL` | 是 | - | SMTP 发件邮箱 |
| `GV_SENDER_PASSWORD` | 是 | - | 邮箱应用专用密码，不要提交到仓库 |
| `GV_RECEIVER_EMAIL` | 是 | - | Google Voice 短信转发邮箱 |
| `GV_SMTP_SERVER` | 否 | `smtp.gmail.com` | SMTP 主机 |
| `GV_SMTP_PORT` | 否 | `587` | `587` 使用 STARTTLS，`465` 使用 TLS 直连 |
| `GV_USE_YAN_YAN` | 否 | `true` | 设为 `false` 时不请求一言 API |
| `GV_YAN_YAN_API` | 否 | `https://v1.hitokoto.cn/` | 一言 API 地址 |
| `DD_BOT_TOKEN` | 否 | - | 钉钉机器人 Token |
| `DD_BOT_SECRET` | 否 | - | 钉钉机器人加签密钥 |

Gmail 账号应使用应用专用密码并去掉其中的空格。脚本只输出密码长度，不输出密码原文。

## 运行与计划

```bash
python3 python/google_voice_auto_sms.py
```

仓库默认计划与脚本头部声明一致：

```cron
0 0 1 */2 *
```

它表示每两个月 1 日 00:00 执行。具体频率应根据账号策略自行评估，并以青龙面板中的任务配置为准。

SMTP 和 HTTP 请求均设置超时；TLS 连接验证服务器证书。邮件发送失败时进程返回非零状态，便于青龙标记任务失败。钉钉通知失败不会改变邮件本身的发送结果。

更多脚本、订阅方式和统一通知变量见仓库根目录 [README](../README.md) 与 [CRON](../CRON.md)。
