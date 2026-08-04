const test = require('node:test');
const assert = require('node:assert/strict');

const { buildEmailMessage } = require('../lib/sendMail');

test('builds a complete UTF-8 SMTP message without external state', () => {
  const message = buildEmailMessage({
    from: 'Notifier',
    subject: '测试通知',
    html: '<strong>ok</strong>',
    user: 'sender@example.com',
    to: 'receiver@example.com',
  });

  assert.match(message, /^From: "Notifier" <sender@example\.com>\r\n/);
  assert.match(message, /Subject: =\?UTF-8\?B\?.+\?=/);
  assert.match(message, /Content-Transfer-Encoding: base64/);
  assert.match(message, /PHN0cm9uZz5vazwvc3Ryb25nPg==/);
  assert.match(message, /\r\n\.$/);
});
