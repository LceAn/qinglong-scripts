/** Build channel-neutral task results without exposing remote markup in mail. */
module.exports = function notice(data, settings, time = new Date().toLocaleString('zh-CN')) {
  const fields = [
    ['签到结果', data.sign_res], ['当前矿石', data.now_score], ['较昨日增长', data.growth],
    ['沾喜气', data.dip_res], ['抽奖结果', data.draw_res], ['游戏结果', data.game_res],
    ['执行时间', time],
  ];
  const title = '🎉 掘金自动签到通知';
  const clean = value => String(value ?? '未知').replace(/[\r\n]+/g, ' ');
  const escape = value => clean(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return {
    title,
    enabled: {
      mail: settings.ENABLE_MAIL,
      dingtalk: settings.ENABLE_DINGTALK,
      wecom: settings.ENABLE_WXWORK,
    },
    content: [`## ${title}`, ...fields.map(([key, value]) => `- ${key}：${escape(value)}`)].join('\n'),
    html: `<h2>${title}</h2><table>` + fields.map(([key, value]) =>
      `<tr><th>${key}</th><td>${escape(value)}</td></tr>`).join('') + '</table>',
  };
};
