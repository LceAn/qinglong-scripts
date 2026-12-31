/**
 * 企业微信机器人通知（原生 https 实现，无需依赖）
 * 用法：await sendWxWork('通知内容');
 */

const httpRequest = require('./webhook');
const env = require('./env');

/**
 * 发送企业微信消息（支持 Markdown）
 * @param {string} markdown - Markdown 内容
 */
async function sendWxWork(markdown) {
  const webhook = env.WEIXIN_WEBHOOK;
  
  if (!webhook) {
    throw new Error('未配置企业微信机器人 Webhook');
  }
  
  const result = await httpRequest(webhook, {
    msgtype: 'markdown',
    markdown: {
      content: markdown,
    },
  });
  
  console.log('企业微信通知发送完成');
  return result;
}

module.exports = sendWxWork;
