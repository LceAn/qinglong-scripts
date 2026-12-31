/**
 * 邮件发送模块（原生实现，无需依赖）
 * 用法：await sendMail({ from: '掘金', subject: '通知', html: '<h1>内容</h1>' });
 */

const tls = require('tls');

const env = require('./env');

/**
 * Base64 编码
 */
function base64Encode(str) {
  return Buffer.from(str).toString('base64');
}

function buildEmailMessage({ from, subject, html, user, to }) {
  if ([from, subject, user, to].some(value => typeof value !== 'string' || /[\r\n\0]/.test(value))
      || [user, to].some(value => !/^[^\s<>@]+@[^\s<>@]+$/.test(value))) {
    throw new Error('Invalid mail header');
  }
  const headers = [
    `From: "${from}" <${user}>`,
    `To: <${to}>`,
    `Subject: =?UTF-8?B?${base64Encode(subject)}?=`,
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
  ].join('\r\n');
  const body = (base64Encode(html).match(/.{1,76}/g) || []).join('\r\n');
  return `${headers}\r\n${body}\r\n\r\n.`;
}

/**
 * 发送邮件（原生 SMTP 实现）
 */
async function sendMail(options) {
  const { from = '掘金助手', subject = '通知', html = '' } = options;
  
  const user = env.EMAIL_USER;
  const pass = env.EMAIL_PASS;
  const to = env.EMAIL_TO || user;
  
  if (!user || !pass) {
    throw new Error('未配置邮箱账号和密码');
  }
  
  // Validate before opening any connection.
  const mail = { from, subject, html, user, to, pass, host: `smtp.${user.split('@')[1]}` };
  const message = buildEmailMessage(mail);
  const socket = tls.connect(465, mail.host, { servername: mail.host, minVersion: 'TLSv1.2' });
  return smtpSession(socket, mail, message);
}

// TCP data chunks do not necessarily end at an SMTP reply boundary.
function smtpSession(socket, mail, message = buildEmailMessage(mail)) {
  const steps = [
    [[220], () => `EHLO ${mail.host}`],
    [[250], () => 'AUTH LOGIN'],
    [[334], () => base64Encode(mail.user)],
    [[334], () => base64Encode(mail.pass)],
    [[235], () => `MAIL FROM:<${mail.user}>`],
    [[250], () => `RCPT TO:<${mail.to}>`],
    [[250, 251], () => 'DATA'],
    [[354], () => message],
    [[250], null],
  ];
  return new Promise((resolve, reject) => {
    let step = 0, buffer = '', continuation = null, finished = false, size = 0;
    const timer = setTimeout(() => fail('TIMEOUT'), 15000);
    function fail(code) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      socket.destroy();
      reject(Object.assign(new Error('SMTP ' + code), { code }));
    }
    socket.on('error', () => fail('DISCONNECTED'));
    socket.on('end', () => fail('DISCONNECTED'));
    socket.on('close', () => fail('DISCONNECTED'));
    socket.on('data', chunk => {
      if (finished) return;
      size += chunk.length;
      if (size > 65536) return fail('RESPONSE_TOO_LARGE');
      buffer += chunk.toString('latin1');
      let end;
      while (!finished && (end = buffer.indexOf('\r\n')) >= 0) {
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        const match = /^(\d{3})(?:([ -]).*)?$/.exec(line);
        if (!match) return fail('BAD_RESPONSE');
        const code = Number(match[1]);
        if (continuation !== null && code !== continuation) return fail('BAD_RESPONSE');
        const [accepted, command] = steps[step];
        if (!accepted.includes(code)) return fail('SMTP_' + code);
        if (match[2] === '-') { continuation = code; continue; }
        continuation = null;
        size = buffer.length;
        step++;
        if (step === steps.length) {
          // A 250 after DATA is final. A broken QUIT cannot undo delivery.
          finished = true;
          clearTimeout(timer);
          resolve();
          try {
            socket.write('QUIT\r\n');
            if (typeof socket.destroySoon === 'function') socket.destroySoon();
            else socket.end();
          } catch { socket.destroy(); }
        } else {
          try { socket.write(command() + '\r\n'); } catch { fail('DISCONNECTED'); }
        }
      }
    });
  });
}

module.exports = sendMail;
module.exports.buildEmailMessage = buildEmailMessage;

module.exports.smtpSession = smtpSession;
