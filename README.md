# 板块周期选股系统 API

基于 Cloudflare Worker 的数据 API 服务，读取 GitHub 上的数据文件并返回 JSON 格式。

## 快速开始

### 1. 安装 Wrangler CLI

```bash
npm install -g wrangler
```

### 2. 登录 Cloudflare

```bash
wrangler login
```

### 3. 部署

```bash
wrangler deploy
```

## API 接口

### 基础信息
- `GET /` - 返回 API 说明

### 接口列表
```bash
GET /api/list
```

### 获取数据

| 类型 | 接口 | 说明 |
|------|------|------|
| 板块报表 | `/api/ban-kuai/latest` | 获取最新 |
| 板块报表 | `/api/ban-kuai?date=20260424` | 获取指定日期 |
| 板块分析 | `/api/ban-fen-xi/latest` | 获取最新 |
| 板块周期 | `/api/ban-zhou-qi/latest` | 获取最新 |
| 连板龙头 | `/api/lian-ban/latest` | 获取最新 |
| 连涨强势 | `/api/lian-zhang/latest` | 获取最新 |
| 全A强势 | `/api/quan-a/latest` | 获取最新 |
| 趋势股 | `/api/qi-shi/latest` | 获取最新 |

### 其他接口

```bash
GET /api/files          # 获取所有可用文件
GET /api/trade-date     # 获取最近交易日
GET /api/trade-date?date=20260424  # 检查指定日期有哪些文件
```

## 使用示例

### JavaScript
```javascript
// 获取最新板块报表
const res = await fetch('https://your-worker.workers.dev/api/ban-kuai/latest');
const data = await res.json();
console.log(data);

// 获取指定日期数据
const res = await fetch('https://your-worker.workers.dev/api/lian-ban?date=20260424');
const data = await res.json();
console.log(data);
```

### Python
```python
import requests

# 获取最新数据
resp = requests.get('https://your-worker.workers.dev/api/ban-kuai/latest')
data = resp.json()
print(data['data'])
```

### cURL
```bash
curl https://your-worker.workers.dev/api/ban-kuai/latest
```

## 响应格式

```json
{
  "success": true,
  "type": "ban-kuai",
  "name": "板块报表",
  "date": "20260424",
  "count": 50,
  "data": [
    {
      "name": "科技板块",
      "change": 5.2,
      "amount": 1000000,
      "led": "龙头股"
    }
  ]
}
```

## 自定义域名（可选）

在 Cloudflare Dashboard 中，可以为 Worker 添加自定义域名，例如：
- `api.yourdomain.com`

## 费用

- Cloudflare Workers 免费额度：每天 100,000 请求
- 足够个人使用

## 项目结构

```
api-service/
├── index.js        # 主程序
├── wrangler.toml   # 配置文件
├── package.json    # 依赖
└── README.md       # 说明文档
```
