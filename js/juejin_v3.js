/**
 * 掘金自动签到脚本 v3.0（整合优化版）
 * 功能：签到 + 抽奖 + 挖矿 + 沾喜气 + 多通道通知
 * 作者：G
 * 优化：2026-03-11
 * 
 * @cron 51 9 * * *
 * 
 * 环境变量:
 * - JUEJIN_COOKIE: 必填，掘金 Cookie
 * - JUEJIN_ENABLE_MAIL: 可选，默认 true，启用邮件通知
 * - JUEJIN_ENABLE_DINGTALK: 可选，默认 true，启用钉钉通知
 * - JUEJIN_ENABLE_WXWORK: 可选，默认 true，启用企业微信通知
 * - JUEJIN_RETRY_TIMES: 可选，默认 3，重试次数
 * - JUEJIN_RETRY_DELAY: 可选，默认 1000，重试延迟 (ms)
 */

const https = require('https');
const http = require('http');
const { URL } = require('url');

// ==================== 配置 ====================
const CONFIG = {
  COOKIE: process.env.JUEJIN_COOKIE || '',
  ENABLE_MAIL: process.env.JUEJIN_ENABLE_MAIL !== 'false',
  ENABLE_DINGTALK: process.env.JUEJIN_ENABLE_DINGTALK !== 'false',
  ENABLE_WXWORK: process.env.JUEJIN_ENABLE_WXWORK !== 'false',
  RETRY_TIMES: parseInt(process.env.JUEJIN_RETRY_TIMES) || 3,
  RETRY_DELAY: parseInt(process.env.JUEJIN_RETRY_DELAY) || 1000,
};

// ==================== 原生 HTTP 请求封装 ====================

/**
 * 原生 HTTP/HTTPS 请求
 */
function httpRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const postData = options.body ? JSON.stringify(options.body) : null;
    
    const reqOptions = {
      hostname: parsedUrl.hostname,
      port: parsedUrl.port || (parsedUrl.protocol === 'https:' ? 443 : 80),
      path: parsedUrl.pathname + parsedUrl.search,
      method: options.method || 'GET',
      headers: options.headers || {},
    };
    
    if (postData) {
      reqOptions.headers['Content-Type'] = 'application/json';
      reqOptions.headers['Content-Length'] = Buffer.byteLength(postData);
    }
    
    const req = (parsedUrl.protocol === 'https:' ? https : http).request(reqOptions, (res) => {
      let chunks = [];
      
      res.on('data', (chunk) => {
        chunks.push(chunk);
      });
      
      res.on('end', () => {
        const response = Buffer.concat(chunks).toString();
        try {
          resolve(JSON.parse(response));
        } catch (e) {
          resolve({ raw: response });
        }
      });
    });
    
    req.on('error', (e) => {
      reject(new Error(`请求失败：${e.message}`));
    });
    
    if (postData) {
      req.write(postData);
    }
    req.end();
  });
}

// API Headers
const getHeaders = () => ({
  'content-type': 'application/json; charset=utf-8',
  'user-agent': 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'accept-encoding': 'gzip, deflate, br',
  'accept-language': 'zh-CN,zh;q=0.9',
  'sec-ch-ua': '"Not_A Brand";v="8", "Chromium";v="120", "Google Chrome";v="120"',
  'sec-ch-ua-mobile': '?0',
  referer: 'https://juejin.cn/',
  accept: '*/*',
  cookie: CONFIG.COOKIE,
});

// ==================== 工具函数 ====================

// 带重试的请求
async function request(url, options = {}, retries = CONFIG.RETRY_TIMES) {
  for (let i = 0; i < retries; i++) {
    try {
      const data = await httpRequest(url, {
        ...options,
        headers: { ...getHeaders(), ...options.headers },
      });
      
      if (data.err_no !== 0) {
        throw new Error(data.err_msg || `API 错误：${data.err_no}`);
      }
      
      return data;
    } catch (error) {
      const isLastTry = i === retries - 1;
      console.log(`请求失败 (尝试 ${i + 1}/${retries}): ${error.message}`);
      
      if (!isLastTry) {
        await sleep(CONFIG.RETRY_DELAY);
      } else {
        throw error;
      }
    }
  }
}

// 安全执行（捕获错误并返回错误信息）
async function safeExecute(fn, name) {
  try {
    const result = await fn();
    return result || `${name}成功`;
  } catch (error) {
    const errorMsg = `${name}失败：${error.message}`;
    console.error(errorMsg);
    return errorMsg;
  }
}

// 休眠
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// ==================== 核心功能 ====================

// 检查今日是否已签到
async function checkTodayStatus() {
  const data = await request('https://api.juejin.cn/growth_api/v1/get_today_status', {
    method: 'GET',
  });
  return data.data;
}

// 签到
async function doSignIn() {
  const data = await request('https://api.juejin.cn/growth_api/v1/check_in', {
    method: 'POST',
  });
  return {
    success: true,
    message: `签到成功！当前积分：${data.data.sum_point}`,
    sumPoint: data.data.sum_point,
  };
}

// 获取当前积分
async function getCurPoint() {
  const data = await request('https://api.juejin.cn/growth_api/v1/get_cur_point', {
    method: 'GET',
  });
  return data.data;
}

// 查询免费抽奖次数
async function getLotteryConfig() {
  const data = await request('https://api.juejin.cn/growth_api/v1/lottery_config/get', {
    method: 'GET',
  });
  return data.data;
}

// 抽奖
async function doDraw() {
  const config = await getLotteryConfig();
  
  if (config.free_count === 0) {
    return '今日已免费抽奖';
  }
  
  const data = await request('https://api.juejin.cn/growth_api/v1/lottery/draw', {
    method: 'POST',
  });
  
  const lotteryName = data.data.lottery_name || '未知奖品';
  const lotteryType = data.data.lottery_type;
  
  if (lotteryType === 1) {
    return `抽奖成功！获得 ${lotteryName} (+66 矿石)`;
  }
  
  return `抽奖成功！获得 ${lotteryName}`;
}

// 挖矿游戏
async function doGame() {
  try {
    const { autoGame } = require('../lib/games/autoRun');
    await autoGame();
    return '挖矿成功！';
  } catch (error) {
    return `挖矿失败：${error.message}`;
  }
}

// 沾喜气
async function doDipLucky() {
  try {
    const dipLucky = require('../lib/dipLucky');
    return await dipLucky();
  } catch (error) {
    return `沾喜气失败：${error.message}`;
  }
}

// ==================== 通知模块 ====================

const notify = require('../lib/notify');
const notice = require('../lib/juejinNotice');

// ==================== 主流程 ====================

(async () => {
  // 检查 Cookie
  if (!CONFIG.COOKIE) {
    console.error('❌ 错误：JUEJIN_COOKIE 环境变量未设置！');
    process.exit(1);
  }
  
  console.log('='.repeat(60));
  console.log('🎉 掘金自动签到任务启动');
  console.log('='.repeat(60));
  
  const startTime = Date.now();
  const result = {
    sign_res: '',
    draw_res: '',
    game_res: '',
    dip_res: '',
    yesterday_score: 0,
    now_score: 0,
    growth: 0,
  };
  
  try {
    // 1. 获取昨日积分
    console.log('\n📊 查询昨日矿石...');
    result.yesterday_score = await safeExecute(getCurPoint, '查询昨日矿石');
    console.log(`昨日矿石：${result.yesterday_score}`);
    await sleep(500);
    
    // 2. 检查是否已签到
    console.log('\n🔍 检查签到状态...');
    const hasSigned = await checkTodayStatus();
    if (hasSigned) {
      result.sign_res = '今日已签到';
      console.log('今日已签到，跳过');
    } else {
      console.log('✍️  执行签到...');
      const signResult = await safeExecute(doSignIn, '签到');
      result.sign_res = signResult.message || signResult;
      console.log(result.sign_res);
    }
    await sleep(500);
    
    // 3. 抽奖
    console.log('\n🎰 执行抽奖...');
    result.draw_res = await safeExecute(doDraw, '抽奖');
    console.log(result.draw_res);
    await sleep(500);
    
    // 4. 挖矿游戏
    console.log('\n⛏️  执行挖矿...');
    result.game_res = await safeExecute(doGame, '挖矿');
    console.log(result.game_res);
    await sleep(500);
    
    // 5. 获取当前积分
    console.log('\n📊 查询当前矿石...');
    result.now_score = await safeExecute(getCurPoint, '查询当前矿石');
    console.log(`当前矿石：${result.now_score}`);
    await sleep(500);
    
    // 6. 沾喜气
    console.log('\n🧧 执行沾喜气...');
    result.dip_res = await safeExecute(doDipLucky, '沾喜气');
    console.log(result.dip_res);
    
    // 7. 计算增长
    result.growth = typeof result.now_score === 'number' && typeof result.yesterday_score === 'number'
      ? result.now_score - result.yesterday_score
      : '未知';
    
    // 8. 发送通知
    console.log('\n📬 发送通知...');
    
    await notify.send(notice(result, CONFIG));
  } catch (error) {
    console.error('\n❌ 任务执行异常:', error.message);
  }
  
  // 9. 执行耗时统计
  const duration = ((Date.now() - startTime) / 1000).toFixed(2);
  console.log('\n' + '='.repeat(60));
  console.log(`✅ 任务完成，总耗时：${duration}秒`);
  console.log('='.repeat(60));
})();
