/** POST one notification. A timeout can mean it was delivered, so never replay it. */
const http = require('node:http');
const https = require('node:https');

module.exports = async function webhook(address, payload, { timeout = 10000 } = {}) {
  let url;
  try { url = new URL(address); } catch { throw new Error('Invalid webhook'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('Invalid webhook');
  }
  const body = Buffer.from(JSON.stringify(payload));
  const transport = url.protocol === 'https:' ? https : http;
  return new Promise((resolve, reject) => {
    let req, settled = false;
    const timer = setTimeout(() => fail('TIMEOUT'), timeout);
    function fail(code) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      req?.destroy();
      reject(Object.assign(new Error('Webhook ' + code), { code }));
    }
    try {
      req = transport.request(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': body.length },
      }, res => {
        const parts = [];
        let size = 0;
        res.on('aborted', () => fail('DISCONNECTED'));
        res.on('error', () => fail('DISCONNECTED'));
        res.on('close', () => { if (!res.complete) fail('DISCONNECTED'); });
        if (res.statusCode < 200 || res.statusCode >= 300) return fail('HTTP_' + res.statusCode);
        res.on('data', chunk => {
          size += chunk.length;
          if (size > 65536) return fail('RESPONSE_TOO_LARGE');
          if (!settled) parts.push(chunk);
        });
        res.on('end', () => {
          if (settled) return;
          let value;
          try { value = JSON.parse(Buffer.concat(parts).toString('utf8')); }
          catch { return fail('BAD_RESPONSE'); }
          if (value?.errcode !== 0) return fail('DECLINED');
          settled = true;
          clearTimeout(timer);
          resolve(value);
        });
      });
      req.on('error', () => fail('DISCONNECTED'));
      req.end(body);
    } catch { fail('INVALID_REQUEST'); }
  });
};
