const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

function createNotifier(channels = {}) {
  const env = { DINGTALK_TOKEN: 'fixture' };
  const module = { exports: {} };
  const imports = { './env': env, ...channels };
  vm.runInNewContext(fs.readFileSync(require.resolve('../lib/notify'), 'utf8'), {
    module, console: { log() {}, error() {} }, require: id => imports[id],
  });
  return { env, notify: module.exports };
}

test('settled results belong to one call, including calls with no channels', async () => {
  const { notify, env } = createNotifier({ './sendDingTalk': async () => {} });
  await notify.send({ content: 'one' });
  assert.equal(notify.getResults().length, 1);
  env.DINGTALK_TOKEN = '';
  await notify.send({});
  assert.equal(notify.getResults().length, 0);
});

test('a slower notification does not overwrite a later batch', async () => {
  let finish;
  const hold = new Promise(resolve => { finish = resolve; });
  const { notify } = createNotifier({
    './sendDingTalk': async text => {
      if (text === 'slow') return hold;
      throw new Error('offline');
    },
  });
  const slow = notify.send({ content: 'slow' });
  const fast = await notify.send({ content: 'fast' });
  finish();
  const first = await slow;
  assert.equal(first[0].status, 'success');
  assert.equal(fast[0].status, 'failed');
  fast[0].status = 'mutated';
  assert.equal(notify.getResults()[0].status, 'failed');
  notify.getResults().pop();
  assert.equal(notify.getResults().length, 1);
});

test('plain text is escaped in mail and independent channels still run', async () => {
  let html;
  const { notify, env } = createNotifier({
    './sendMail': async options => { html = options.html; },
    './sendDingTalk': async () => { throw new Error('offline'); },
  });
  env.EMAIL_USER = 'demo';
  env.EMAIL_PASS = 'fixture';
  const results = await notify.send({ content: '<a>&' });
  assert.equal(html, '<pre>&lt;a&gt;&amp;</pre>');
  assert.equal(results[0].status, 'success');
  assert.equal(results[1].status, 'failed');
});

test('disabled channels stay disabled and diagnostic text cannot leak URLs', async () => {
  const { notify, env } = createNotifier({
    './sendDingTalk': async () => { throw new Error('https://example.invalid/?key=must-stay-private'); },
    './sendWxWork': async () => assert.fail('disabled channel'),
  });
  env.WEIXIN_WEBHOOK = 'unused';
  const result = await notify.send({ content: 'hello', enabled: { wecom: false } });
  assert.equal(result.length, 1);
  assert.equal(result[0].status, 'failed');
  assert.doesNotMatch(result[0].error, /http|private/);
  assert.equal((await notify.send({ enabled: { wecom: false, dingtalk: false } })).length, 0);
});
