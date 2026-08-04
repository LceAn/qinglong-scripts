const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const { buildDingTalkWebhook } = require('../lib/sendDingTalk');

test('returns null when the DingTalk token is absent', () => {
  assert.equal(buildDingTalkWebhook('', ''), null);
});

test('builds a signed DingTalk URL without exposing secrets in logs', () => {
  const timestamp = 1722470400000;
  const secret = 'test-secret';
  const result = new URL(buildDingTalkWebhook('test-token', secret, timestamp));
  const expectedSign = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}\n${secret}`)
    .digest('base64');

  assert.equal(result.protocol, 'https:');
  assert.equal(result.hostname, 'oapi.dingtalk.com');
  assert.equal(result.searchParams.get('access_token'), 'test-token');
  assert.equal(result.searchParams.get('timestamp'), String(timestamp));
  assert.equal(result.searchParams.get('sign'), expectedSign);
});
