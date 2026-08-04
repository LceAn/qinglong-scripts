# 掘金签到脚本

当前入口为 `juejin_v3.js`，使用 Node.js 原生模块完成签到、免费抽奖、积分查询和可选通知。

## 环境变量

| 变量 | 必填 | 说明 |
| --- | --- | --- |
| `JUEJIN_COOKIE` | 是 | 掘金请求 Cookie |
| `JUEJIN_RETRY_TIMES` | 否 | 请求重试次数，默认 `3` |
| `JUEJIN_RETRY_DELAY` | 否 | 重试间隔毫秒，默认 `1000` |
| `JUEJIN_ENABLE_MAIL` | 否 | 设为 `false` 禁用邮件 |
| `JUEJIN_ENABLE_DINGTALK` | 否 | 设为 `false` 禁用钉钉 |
| `JUEJIN_ENABLE_WXWORK` | 否 | 设为 `false` 禁用企业微信 |
| `JUEJIN_EMAIL_USER` | 否 | 邮件发件账号 |
| `JUEJIN_EMAIL_PASS` | 否 | 邮箱授权码 |
| `JUEJIN_EMAIL_TO` | 否 | 收件账号 |
| `DD_BOT_TOKEN` | 否 | 青龙标准钉钉 Token |
| `DD_BOT_SECRET` | 否 | 钉钉加签密钥 |
| `JUEJIN_WEIXIN_WEBHOOK` | 否 | 企业微信 Webhook |

```bash
node js/juejin_v3.js
```

默认计划为每天 09:51。Cookie 缺失时脚本会在发起请求前退出。SMTP 使用 TLS 1.2 以上版本并验证服务器证书。

`juejin_v2.js` 仅保留历史参考，不应创建新任务。
