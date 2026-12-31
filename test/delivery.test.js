const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter, once } = require('node:events');
const http = require('node:http');
const { buildEmailMessage, smtpSession } = require('../lib/sendMail');

const mail = { from: 'notify', user: 'a@example.invalid', pass: 'fixture',
  to: 'b@example.invalid', subject: 'result', html: '可读'.repeat(100), host: 'example.invalid' };

function fakeSocket() {
  const socket = new EventEmitter();
  socket.sent = [];
  socket.write = text => socket.sent.push(text);
  socket.destroy = socket.end = () => { socket.closed = true; };
  return socket;
}

test('MIME lines are bounded, and header line breaks are rejected', () => {
  const message = buildEmailMessage(mail);
  const body = message.slice(message.indexOf('\r\n\r\n') + 4).split('\r\n');
  assert.ok(body.every(l => l.length <= 76));
  assert.throws(() => buildEmailMessage({ ...mail, to: 'a\nb' }));
});

test('SMTP waits for complete multiline responses and a final acceptance', async () => {
  const socket = fakeSocket();
  const done = smtpSession(socket, mail);
  const reply = line => socket.emit('data', Buffer.from(line));
  reply('22');
  assert.equal(socket.sent.length, 0);
  reply('0 ready\r\n');
  reply('250-first\r\n250-SIZE 90000\r\n2');
  assert.equal(socket.sent.length, 1);
  reply('50 OK\r\n');
  for (const code of [334, 334, 235, 250, 251, 354, 250]) reply(code + ' ok\r\n');
  await done;
  assert.equal(socket.sent.at(-1), 'QUIT\r\n');
  assert.ok(socket.closed);
});

test('SMTP rejects 421, close, malformed and oversized replies without echoing them', async () => {
  for (const input of ['421 secret-text\r\n', null, 'bad\r\n', 'x'.repeat(65537)]) {
    const socket = fakeSocket();
    const done = smtpSession(socket, mail);
    if (input == null) socket.emit('close');
    else socket.emit('data', Buffer.from(input));
    await assert.rejects(done, error => !error.message.includes('secret-text'));
    assert.ok(socket.closed);
  }
});

test('one HTTP client handles Unicode, timeout, oversized, broken and error replies', async t => {
  const send = require('../lib/webhook');
  const server = http.createServer(async (req, res) => {
    const parts = [];
    for await (const part of req) parts.push(part);
    if (req.url === '/slow') return;
    if (req.url === '/large') return res.end('a'.repeat(65537));
    if (req.url === '/error') { res.statusCode = 503; return res.end('{"errcode":0}'); }
    if (req.url === '/bad') return res.end('<html>');
    if (req.url === '/denied') return res.end('{"errcode":42,"errmsg":"secret-text"}');
    if (req.url === '/close') return res.destroy();
    res.end(JSON.stringify({ errcode: 0, received: JSON.parse(Buffer.concat(parts)) }));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.close(); server.closeAllConnections(); });
  const url = 'http://127.0.0.1:' + server.address().port;
  assert.equal((await send(url, { text: '你好' })).received.text, '你好');
  for (const name of ['large', 'error', 'bad', 'denied', 'close', 'slow']) {
    await assert.rejects(send(url + '/' + name, {}, { timeout: name === 'slow' ? 80 : 2500 }),
      error => !error.message.includes('secret-text') && !error.message.includes('127.0.0.1'));
  }
  await assert.rejects(send('file:///unused', {}));
});

test('event formatting keeps zero values and respects configured channel switches', () => {
  const notice = require('../lib/juejinNotice');
  const event = notice({ now_score: 0, sign_res: '<b>A&B</b>' }, { ENABLE_MAIL: false }, 'today');
  assert.equal(event.enabled.mail, false);
  assert.match(event.content, /当前矿石：0/);
  assert.match(event.html, /&lt;b&gt;A&amp;B&lt;\/b&gt;/);
  assert.doesNotMatch(event.html, /<b>/);
});
