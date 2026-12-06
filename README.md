# 抖音号查询工作台 · Netlify 版

纯 Serverless，不需要服务器、不需要信用卡。

## 部署

1. GitHub 仓库连到 Netlify
2. Build command: 留空
3. Publish directory: `public`
4. Functions directory: `netlify/functions`（netlify.toml 已配好）

## API

```
GET /api/resolve?q=抖音号
```

返回：
```json
{
  "ok": true,
  "q": "douyin",
  "nickname": "抖音小助手",
  "follower": 49047000,
  "aweme": 1279,
  "signature": "...",
  "home": "https://www.douyin.com/user/..."
}
```
