# echoip-cf-worker

将 [echoip](https://github.com/mpolden/echoip) 重写为 Cloudflare Worker 版本，提供 IP 地址查询服务。

## 使用

```
$ curl https://your-worker.workers.dev
203.0.113.1

$ curl https://your-worker.workers.dev/json
{
  "ip": "203.0.113.1",
  "ip_decimal": 3405803777,
  "country": "US",
  "country_iso": "US",
  "country_eu": false,
  "city": "Ashburn",
  "latitude": 39.03,
  "longitude": -77.5,
  "time_zone": "America/New_York",
  "asn": "AS15169",
  "asn_org": "Google LLC"
}

$ curl https://your-worker.workers.dev/country
US

$ curl https://your-worker.workers.dev/city
Ashburn

$ curl https://your-worker.workers.dev/asn
AS15169
```

## 端点

| 端点 | 说明 |
|------|------|
| `GET /` | 浏览器 → HTML 页面 / curl → 纯文本 IP / `Accept: application/json` → JSON |
| `GET /ip` | 纯文本 IP |
| `GET /json` | JSON 格式响应 |
| `GET /country` | 国家代码 |
| `GET /country-iso` | 国家代码 |
| `GET /city` | 城市 |
| `GET /coordinates` | 经纬度 |
| `GET /asn` | ASN 号码 |
| `GET /asn-org` | ASN 组织 |
| `GET /port/{port}` | 端口检测（需启用） |
| `GET /health` | 健康检查 |
| `?ip=1.2.3.4` | 查询指定 IP 的地理信息 |

## 部署

```bash
npm install
npx wrangler deploy
```

## 环境变量

| 变量 | 说明 |
|------|------|
| `IP_HEADERS` | 信任的 IP 头，逗号分隔（如 `X-Real-IP,X-Forwarded-For`） |
| `PORT_CHECK` | 设为任意值启用端口检测端点 |
| `REVERSE_LOOKUP` | 设为任意值启用反向域名查询 |

## 数据来源

地理位置和 ASN 数据来自 Cloudflare 边缘节点的 `request.cf` 属性，无需额外配置或 GeoIP 数据库。

## License

BSD 3-Clause
