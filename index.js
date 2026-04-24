/**
 * 板块周期选股系统 API
 * 基于 Cloudflare Worker
 * 
 * 接口列表：
 * GET / - 返回接口说明
 * GET /api/list - 获取所有可用接口
 * GET /api/ban-kuai?date=20260424 - 板块报表
 * GET /api/ban-kuai/latest - 板块报表最新
 * GET /api/ban-fen-xi?date=20260424 - 板块分析图
 * GET /api/ban-fen-xi/latest - 板块分析图最新
 * GET /api/ban-zhou-qi?date=20260424 - 板块周期总览图
 * GET /api/ban-zhou-qi/latest - 板块周期总览图最新
 * GET /api/lian-ban?date=20260424 - 连板龙头
 * GET /api/lian-ban/latest - 连板龙头最新
 * GET /api/lian-zhang?date=20260424 - 连涨强势股
 * GET /api/lian-zhang/latest - 连涨强势股最新
 * GET /api/quan-a?date=20260424 - 全A强势股
 * GET /api/quan-a/latest - 全A强势股最新
 * GET /api/qi-shi?date=20260424 - 趋势股
 * GET /api/qi-shi/latest - 趋势股最新
 * GET /api/trade-date?date=20260424 - 获取指定日期的文件列表
 * GET /api/files - 获取所有可用文件列表
 */

let GITHUB_RAW_URL = "https://raw.githubusercontent.com/wei808/sector-cycle-system/main";

// 文件路径映射
const FILE_PATHS = {
  'ban-kuai': '板块报表/板块报表',
  'ban-fen-xi': '板块分析图/板块分析图',
  'ban-zhou-qi': '板块周期总览图/板块周期总览图',
  'lian-ban': '连板龙头/连板龙头',
  'lian-zhang': '连涨强势股/连涨强势股',
  'quan-a': '全A龙头分布图/全A龙头分布图',
  'qi-shi': '趋势股/趋势股',
};

const FILE_NAMES = {
  'ban-kuai': '板块报表',
  'ban-fen-xi': '板块分析图',
  'ban-zhou-qi': '板块周期总览图',
  'lian-ban': '连板龙头',
  'lian-zhang': '连涨强势股',
  'quan-a': '全A龙头分布图',
  'qi-shi': '趋势股',
};

// 辅助函数：从 URL 获取文本内容
async function fetchText(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return await response.text();
}

// 辅助函数：解析 txt 文件为 JSON
function parseTxtToJson(text, type) {
  const lines = text.trim().split('\n');
  const result = {
    success: true,
    count: 0,
    data: []
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const parts = line.split('\t');
    if (parts.length < 2) continue;

    const item = parseLine(parts, type);
    if (item) {
      result.data.push(item);
      result.count++;
    }
  }

  return result;
}

// 解析每行数据
function parseLine(parts, type) {
  // 根据不同类型解析
  switch (type) {
    case 'ban-kuai':
      // 板块报表格式
      return {
        name: parts[0] || '',
        change: parseFloat(parts[1]) || 0,
        amount: parseFloat(parts[2]) || 0,
        led: parts[3] || '',
      };
    case 'lian-ban':
      // 连板龙头格式
      return {
        code: parts[0] || '',
        name: parts[1] || '',
        change: parseFloat(parts[2]) || 0,
        days: parseInt(parts[3]) || 0,
      };
    case 'quan-a':
      // 全A强势股格式
      return {
        code: parts[0] || '',
        name: parts[1] || '',
        change: parseFloat(parts[2]) || 0,
        amount: parseFloat(parts[3]) || 0,
        signal: parts[4] || '',
      };
    case 'lian-zhang':
      // 连涨强势股格式
      return {
        code: parts[0] || '',
        name: parts[1] || '',
        change: parseFloat(parts[2]) || 0,
        days: parseInt(parts[3]) || 0,
      };
    case 'qi-shi':
      // 趋势股格式
      return {
        code: parts[0] || '',
        name: parts[1] || '',
        change: parseFloat(parts[2]) || 0,
        trend: parts[3] || '',
      };
    case 'ban-fen-xi':
    case 'ban-zhou-qi':
      // 板块分析/周期格式
      return {
        name: parts[0] || '',
        value: parseFloat(parts[1]) || 0,
        change: parseFloat(parts[2]) || 0,
      };
    default:
      // 默认格式：返回原始数据
      return parts.reduce((obj, val, idx) => {
        obj[`field${idx}`] = val;
        return obj;
      }, {});
  }
}

// 辅助函数：获取工作日日期
function getWorkdays(days = 20) {
  const dates = [];
  const today = new Date();
  
  for (let i = 0; i < days && dates.length < 20; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    
    const day = date.getDay();
    // 跳过周末
    if (day !== 0 && day !== 6) {
      const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
      dates.push(dateStr);
    }
  }
  
  return dates;
}

// 辅助函数：查找最新文件
async function findLatestFile(category) {
  const basePath = FILE_PATHS[category];
  if (!basePath) return null;

  const workdays = getWorkdays(20);
  
  for (const date of workdays) {
    const url = `${GITHUB_RAW_URL}/data/${basePath}${date}.txt`;
    try {
      const response = await fetch(url, { method: 'HEAD' });
      if (response.ok) {
        return { url, date };
      }
    } catch (e) {
      // 继续尝试下一个日期
    }
  }
  
  return null;
}

// 辅助函数：添加 CORS 头
function addCorsHeaders(response) {
  const newResponse = new Response(response.body, response);
  newResponse.headers.set('Access-Control-Allow-Origin', '*');
  newResponse.headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
  newResponse.headers.set('Access-Control-Allow-Headers', 'Content-Type');
  return newResponse;
}

// 主处理器
async function handleRequest(request, env) {
  // 设置 GitHub URL
  if (env && env.GITHUB_RAW_URL) {
    GITHUB_RAW_URL = env.GITHUB_RAW_URL;
  }
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/|\/$/g, '');
  
  // CORS 预检请求
  if (request.method === 'OPTIONS') {
    return addCorsHeaders(new Response(null, { status: 204 }));
  }

  try {
    let result;

    // 路由处理
    if (path === '' || path === 'index') {
      // 首页 - 返回接口说明
      result = new Response(JSON.stringify({
        name: '板块周期选股系统 API',
        version: '1.0.0',
        endpoints: {
          'GET /': '返回接口说明',
          'GET /api/list': '获取所有可用接口',
          'GET /api/{type}?date=YYYYMMDD': '获取指定日期数据',
          'GET /api/{type}/latest': '获取最新数据',
          'GET /api/files': '获取所有可用文件列表',
          'GET /api/trade-date': '获取最近交易日列表',
        },
        types: Object.keys(FILE_NAMES)
      }, null, 2), {
        headers: { 'Content-Type': 'application/json; charset=utf-8' }
      });
      return addCorsHeaders(result);
    }

    if (path === 'api/list') {
      // 返回所有接口列表
      const list = Object.entries(FILE_NAMES).map(([key, name]) => ({
        type: key,
        name: name,
        endpoints: {
          latest: `/api/${key}/latest`,
          byDate: `/api/${key}?date=YYYYMMDD`
        }
      }));
      
      result = new Response(JSON.stringify({
        success: true,
        count: list.length,
        data: list
      }, null, 2), {
        headers: { 'Content-Type': 'application/json; charset=utf-8' }
      });
      return addCorsHeaders(result);
    }

    if (path === 'api/files') {
      // 返回所有可用文件
      const files = [];
      for (const [type, basePath] of Object.entries(FILE_PATHS)) {
        const latest = await findLatestFile(type);
        files.push({
          type,
          name: FILE_NAMES[type],
          latestDate: latest ? latest.date : null,
          latestUrl: latest ? latest.url : null
        });
      }
      
      result = new Response(JSON.stringify({
        success: true,
        data: files
      }, null, 2), {
        headers: { 'Content-Type': 'application/json; charset=utf-8' }
      });
      return addCorsHeaders(result);
    }

    if (path === 'api/trade-date') {
      // 返回最近交易日
      const date = url.searchParams.get('date');
      
      if (date) {
        // 获取指定日期的文件列表
        const files = [];
        for (const [type, basePath] of Object.entries(FILE_PATHS)) {
          const url = `${GITHUB_RAW_URL}/data/${basePath}${date}.txt`;
          try {
            const response = await fetch(url, { method: 'HEAD' });
            if (response.ok) {
              files.push({
                type,
                name: FILE_NAMES[type],
                url
              });
            }
          } catch (e) {}
        }
        
        result = new Response(JSON.stringify({
          success: true,
          date,
          count: files.length,
          data: files
        }, null, 2), {
          headers: { 'Content-Type': 'application/json; charset=utf-8' }
        });
      } else {
        // 返回最近交易日列表
        result = new Response(JSON.stringify({
          success: true,
          data: getWorkdays(20)
        }, null, 2), {
          headers: { 'Content-Type': 'application/json; charset=utf-8' }
        });
      }
      return addCorsHeaders(result);
    }

    // 数据接口
    const pathParts = path.replace('api/', '').split('/');
    const type = pathParts[0];
    const action = pathParts[1];
    
    if (!FILE_PATHS[type]) {
      result = new Response(JSON.stringify({
        success: false,
        error: `未知的类型: ${type}`,
        availableTypes: Object.keys(FILE_NAMES)
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json; charset=utf-8' }
      });
      return addCorsHeaders(result);
    }

    let fileUrl, targetDate;

    if (action === 'latest' || !action) {
      // 获取最新数据
      const latest = await findLatestFile(type);
      if (!latest) {
        result = new Response(JSON.stringify({
          success: false,
          error: '未找到可用数据'
        }), {
          status: 404,
          headers: { 'Content-Type': 'application/json; charset=utf-8' }
        });
        return addCorsHeaders(result);
      }
      fileUrl = latest.url;
      targetDate = latest.date;
    } else {
      // 获取指定日期数据
      targetDate = action;
      fileUrl = `${GITHUB_RAW_URL}/data/${FILE_PATHS[type]}${targetDate}.txt`;
    }

    // 获取数据
    const text = await fetchText(fileUrl);
    const data = parseTxtToJson(text, type);

    result = new Response(JSON.stringify({
      success: true,
      type,
      name: FILE_NAMES[type],
      date: targetDate,
      url: fileUrl,
      ...data
    }, null, 2), {
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
    return addCorsHeaders(result);

  } catch (error) {
    result = new Response(JSON.stringify({
      success: false,
      error: error.message
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
    return addCorsHeaders(result);
  }
}

addEventListener('fetch', event => {
  event.respondWith(handleRequest(event.request, env));
});
