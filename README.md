# qinglong-scripts

> Scheduled automation scripts for the QingLong (青龙) panel: Juejin check-in, Baidu Tieba and Baidu Wangpan tasks, and a Google Voice keep-alive email.

[![CI](https://github.com/LceAn/qinglong-scripts/actions/workflows/test.yml/badge.svg)](https://github.com/LceAn/qinglong-scripts/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Node.js 18+](https://img.shields.io/badge/node-18%2B-339933.svg)
![Python 3.9+](https://img.shields.io/badge/python-3.9%2B-3776ab.svg)

English · [简体中文](README.zh-CN.md)

A collection of JavaScript and Python scripts meant to run as scheduled tasks inside the QingLong panel. Every script reads its account credentials from environment variables only, so no cookie, token or mailbox password needs to live in this repository.

`await notify.send(options)` returns the results for that call in channel order. `notify.getResults()` exposes a copy of the most recently started batch once it settles. Tests run on local fixtures.

## Notification delivery

The v3 script builds one event for all enabled channels. Webhooks share a 10-second deadline and a 64 KiB response limit. A successful HTTP status also needs a valid JSON acknowledgement. SMTP waits for complete replies, including multiline greetings, with a 15-second deadline. A close before acceptance counts as a failure.

The batch result records one status per attempted channel. Failures expose a short category or numeric status. Automatic retries are disabled because a timeout can occur after delivery. Check the receiving channel before repeating a notification. The test suite uses local loopback and simulated mail sockets.

## Features

- Juejin daily check-in (`js/juejin_v3.js`): checks whether today is already signed, signs in, enters the free lottery, queries points before and after, and runs the "沾喜气" lucky dip; requests retry with configurable count and delay.
- Juejin notifications over three channels: email, DingTalk (with optional HMAC-SHA256 signing) and WeCom webhook, each switchable by environment variable.
- Baidu Tieba (`python/baidu_tieba.py`): fetches the forums the account follows and signs them in batches.
- Baidu Wangpan (`python/baidu_wangpan.py`): daily check-in, the daily quiz, and account level / growth info.
- Google Voice (`python/google_voice_auto_sms.py`): sends a keep-alive email through SMTP to the Google Voice SMS-forwarding address, with a daily quote in the body and optional DingTalk result notification.
- Default schedules for every script are recorded in `cron.yml` and as `@cron` headers in the scripts themselves; `lib/` holds shared helpers and is never scheduled as a task.
- Node built-in test runner covers DingTalk URL signing and SMTP message construction; no external service is called in tests.

## Quick Start

Requires Node.js 18+ and Python 3.9+ (CI runs Node.js 22 and Python 3.11). Python dependencies are listed in `requirements.txt` (`requests>=2.32,<3`); the JavaScript scripts use the Node.js standard library only.

```bash
git clone https://github.com/LceAn/qinglong-scripts.git
cd qinglong-scripts
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
npm test
```

## Usage

### Scripts

| Script | Default schedule (`@cron`) | Required environment |
| --- | --- | --- |
| `js/juejin_v3.js` | `51 9 * * *` (daily 09:51) | `JUEJIN_COOKIE` |
| `python/baidu_tieba.py` | `0 9 * * *` (daily 09:00) | `BAIDU_TIEBA_COOKIE`, falls back to `BAIDU_COOKIE` |
| `python/baidu_wangpan.py` | `0 8 * * *` (daily 08:00) | `BAIDU_WANGPAN_COOKIE`, falls back to `BAIDU_COOKIE` |
| `python/google_voice_auto_sms.py` | `0 0 1 */2 *` (00:00 on day 1, every two months) | `GV_SENDER_EMAIL`, `GV_SENDER_PASSWORD`, `GV_RECEIVER_EMAIL` |

Run a script locally after exporting its variables:

```bash
node js/juejin_v3.js
python3 python/baidu_tieba.py
python3 python/baidu_wangpan.py
python3 python/google_voice_auto_sms.py
```

`js/juejin_v2.js` is an older copy kept for reference. It requires `lib/signIn`, `lib/draw` and `lib/getPoint`, which are no longer in the repository, so it does not run. Do not schedule it; use `js/juejin_v3.js` for new deployments. The Baidu scripts print the notification instead of sending it when the QingLong `notify` module is not importable.

### QingLong subscription

```bash
ql repo https://github.com/LceAn/qinglong-scripts.git "js/|python/" "" "lib/"
```

The whitelist `js/|python/` limits task creation to those two directories, the blacklist is empty, and `lib/` is declared as a dependency directory so pulled helper modules are stored but not scheduled. `cron.yml` is a reference list of plan entries and is not turned into tasks either.

`@cron` comments only apply when a task is first added. To change a schedule later, edit it in the QingLong panel; the repo's [CRON.md](CRON.md) (Chinese) explains the three ways to configure schedules and the `ql repo` arguments.

### Configuration

Juejin and shared notification variables:

| Variable | Purpose |
| --- | --- |
| `JUEJIN_COOKIE` | Juejin request cookie (required by `js/juejin_v3.js`) |
| `JUEJIN_RETRY_TIMES` | Request retry count, default `3` |
| `JUEJIN_RETRY_DELAY` | Delay between retries in milliseconds, default `1000` |
| `JUEJIN_EMAIL_USER` | Sender mailbox for Juejin email notifications |
| `JUEJIN_EMAIL_PASS` | Mailbox authorization code / app password |
| `JUEJIN_EMAIL_TO` | Recipient mailbox; defaults to the sender |
| `DD_BOT_TOKEN` | DingTalk bot token, shared by all scripts |
| `DD_BOT_SECRET` | DingTalk signing secret (optional) |
| `JUEJIN_WEIXIN_WEBHOOK` | WeCom bot webhook |
| `JUEJIN_ENABLE_MAIL` | Enable Juejin email notifications, default `true`; set `false` to disable |
| `JUEJIN_ENABLE_DINGTALK` | Enable Juejin DingTalk notifications, default `true` |
| `JUEJIN_ENABLE_WXWORK` | Enable Juejin WeCom notifications, default `true` |

Google Voice script:

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `GV_SENDER_EMAIL` | yes | - | SMTP sender mailbox |
| `GV_SENDER_PASSWORD` | yes | - | Mailbox app password |
| `GV_RECEIVER_EMAIL` | yes | - | Google Voice SMS-forwarding mailbox |
| `GV_SMTP_SERVER` | no | `smtp.gmail.com` | SMTP host |
| `GV_SMTP_PORT` | no | `587` | `587` uses STARTTLS, `465` uses TLS |
| `GV_USE_YAN_YAN` | no | `true` | Set `false` to skip the daily-quote API |
| `GV_YAN_YAN_API` | no | `https://v1.hitokoto.cn/` | Daily-quote API endpoint |
| `DD_BOT_TOKEN` | no | - | DingTalk bot token for the result notification |
| `DD_BOT_SECRET` | no | - | DingTalk signing secret |

Further notes for the Google Voice script are in [python/google_voice_auto_sms_README.md](python/google_voice_auto_sms_README.md) (Chinese).

### Safety and provenance

- Cookies, bot tokens and mailbox app passwords belong in QingLong environment variables. Do not paste real credentials into issues, log screenshots or examples.
- The automated endpoints may change, be rate limited, or be restricted by each service's terms. Keep execution frequency reasonable and check the applicable terms yourself.
- Email connections verify TLS certificates, and logs print only the password length, never the password itself. The Google Voice script exits non-zero when the email cannot be sent.
- Script headers record their authors: the Juejin scripts credit "G", and the Google Voice script was originally written by karllee830 and later optimized for this repository. The repository is MIT-licensed, but review the provenance and upstream terms of each script before redistributing it.

## Project Structure

```
qinglong-scripts/
├── js/
│   ├── juejin_v3.js        # current Juejin check-in script
│   ├── juejin_v2.js        # legacy copy, missing modules, do not schedule
│   └── README.md           # Juejin script notes (Chinese)
├── python/
│   ├── baidu_tieba.py
│   ├── baidu_wangpan.py
│   ├── google_voice_auto_sms.py
│   └── google_voice_auto_sms_README.md
├── lib/                    # shared JS helpers: notify, mail, DingTalk, WeCom, env, dipLucky, games
├── test/                   # node:test unit tests
├── cron.yml                # reference schedule mapping
├── CRON.md                 # subscription and schedule notes (Chinese)
├── package.json
├── requirements.txt
├── CHANGELOG.md
└── ROADMAP.md
```

## Testing

```bash
pip install -r requirements.txt
npm test
find js lib -name '*.js' -print0 | xargs -0 -n1 node --check
python -m compileall -q python
```

`npm test` runs `node --test` over `test/`, which checks DingTalk webhook URL signing and the raw SMTP message builder. The tests never call sign-in or notification endpoints. CI executes the same checks on Node.js 22 and Python 3.11.

## Documentation

- [CHANGELOG.md](CHANGELOG.md) — release history
- [ROADMAP.md](ROADMAP.md) — planned changes
- [CRON.md](CRON.md) — subscription command, schedule options and notes (Chinese)
- [js/README.md](js/README.md) — Juejin script variables and usage (Chinese)
- [python/google_voice_auto_sms_README.md](python/google_voice_auto_sms_README.md) — Google Voice script details (Chinese)

## License

MIT — see [LICENSE](LICENSE).
