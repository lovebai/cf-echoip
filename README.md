# echoip-cf-worker

将 [echoip](https://github.com/mpolden/echoip) 重写为 Cloudflare Worker 版本，提供 IP 地址查询服务。

- GitHub 开源地址：[https://github.com/lovebai/cf-echoip](https://github.com/lovebai/cf-echoip)

## 使用

```
$ curl https://your-worker.workers.dev
203.0.113.1

$ curl https://your-worker.workers.dev/json
{
  "ip": "203.0.113.1",
  "ip_decimal": "3405803777",
  "country": "United States",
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
United States

$ curl https://your-worker.workers.dev/country-iso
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
| `GET /country` | 国家名称（如 `United States`） |
| `GET /country-iso` | 国家 ISO 代码（如 `US`） |
| `GET /city` | 城市 |
| `GET /coordinates` | 经纬度 |
| `GET /asn` | ASN 号码 |
| `GET /asn-org` | ASN 组织 |
| `GET /health` | 健康检查 |
| `GET /ads.txt` | 返回环境变量 `ADS_TXT` 配置内容（未配置时返回 404） |
| `?ip=1.2.3.4` | 查询指定 IP（返回该 IP 的十进制表示及可选反向域名；不附加客户端的 `request.cf` 地理信息） |

## 部署与开发

```bash
npm install
npm test
npm run typecheck
npx wrangler deploy
```

## 环境变量

| 变量 | 说明 |
|------|------|
| `IP_HEADERS` | 信任的 IP 头，逗号分隔（如 `X-Real-IP,X-Forwarded-For`） |
| `REVERSE_LOOKUP` | 设为任意非空值启用反向域名查询（通过 Cloudflare DoH PTR 解析） |
| `ADS_TXT` | 可选，`/ads.txt` 端点返回的纯文本内容 |

## 数据来源

地理位置和 ASN 数据来自 Cloudflare 边缘节点的 `request.cf` 属性，无需额外配置或 GeoIP 数据库。

## License

BSD 3-Clause
