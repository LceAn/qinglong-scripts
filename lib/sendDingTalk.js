/**
 * 钉钉机器人通知（原生 https 实现，无需依赖）
 * 使用青龙标准环境变量：DD_BOT_TOKEN, DD_BOT_SECRET
 * 用法：await sendDingTalk('通知内容');
 */

const httpRequest = require('./webhook');
const crypto = require('crypto');

/**
 * 获取钉钉 Webhook（支持青龙标准环境变量）
 */
function buildDingTalkWebhook(token, secret, timestamp = Date.now()) {
  if (!token) {
    return null;
  }

  const webhook = new URL('https://oapi.dingtalk.com/robot/send');
  webhook.searchParams.set('access_token', token);

  // 如果配置了签名密钥，添加签名
  if (secret) {
    const timestampText = String(timestamp);
    const stringToSign = `${timestampText}\n${secret}`;
    const sign = crypto
      .createHmac('sha256', secret)
      .update(stringToSign)
      .digest('base64');
    webhook.searchParams.set('timestamp', timestampText);
    webhook.searchParams.set('sign', sign);
  }

  return webhook.toString();
}

function getDingTalkWebhook() {
  return buildDingTalkWebhook(
    process.env.DD_BOT_TOKEN,
    process.env.DD_BOT_SECRET,
  );
}

/**
 * 发送钉钉消息（支持 Markdown）
 * @param {string} content - 消息内容（支持 Markdown）
 * @param {string} title - 标题（可选）
 */
async function sendDingTalk(content, title = '通知') {
  const webhook = getDingTalkWebhook();
  
  if (!webhook) {
    console.log('ℹ️  未配置 DD_BOT_TOKEN，跳过钉钉通知');
    return;
  }
  
  await httpRequest(webhook, {
    msgtype: 'markdown',
    markdown: {
      title: title,
      text: content,
    },
  });
  
  console.log('✅ 钉钉通知发送完成');
}

module.exports = sendDingTalk;
module.exports.buildDingTalkWebhook = buildDingTalkWebhook;
