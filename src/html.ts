export interface HTMLData {
  ip: string
  ipDecimal: string
  city?: string
  country?: string
  countryISO?: string
  countryEU: boolean
  regionName?: string
  regionCode?: string
  postalCode?: string
  latitude?: number
  longitude?: number
  timezone?: string
  asn?: string
  asnOrg?: string
  hostname?: string
  host: string
  json: string
}

export function escapeHTML(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

export function renderHTML(data: HTMLData): string {
  const { ip, country, city, asn, asnOrg, latitude, longitude, json, host } = data
  const hasCoords = latitude !== undefined && longitude !== undefined

  const infoItems: string[] = []
  if (country) infoItems.push(`<span>${escapeHTML(country)}</span>`)
  if (city) infoItems.push(`<span>${escapeHTML(city)}</span>`)
  if (hasCoords) infoItems.push(`<span>${latitude.toFixed(4)}, ${longitude.toFixed(4)}</span>`)
  if (asn) infoItems.push(`<span>${escapeHTML(asn)}</span>`)
  if (asnOrg) infoItems.push(`<span>${escapeHTML(asnOrg)}</span>`)

  const cmdItems: string[] = [
    `<span class="prompt">$</span>`,
    `<a href="/" class="cmd">curl ${escapeHTML(host)}/</a>`,
    `<span class="sep">|</span>`,
    `<a href="/ip" class="cmd">/ip</a>`,
  ]
  if (country) {
    cmdItems.push(
      `<span class="sep">|</span>`,
      `<a href="/country" class="cmd">/country</a>`,
      `<a href="/country-iso" class="cmd">/country-iso</a>`,
    )
  }
  if (city) {
    cmdItems.push(`<span class="sep">|</span>`, `<a href="/city" class="cmd">/city</a>`)
  }
  if (hasCoords) {
    cmdItems.push(
      `<span class="sep">|</span>`,
      `<a href="/coordinates" class="cmd">/coordinates</a>`,
    )
  }
  if (asn) {
    cmdItems.push(
      `<span class="sep">|</span>`,
      `<a href="/asn" class="cmd">/asn</a>`,
      `<a href="/asn-org" class="cmd">/asn-org</a>`,
    )
  }
  cmdItems.push(`<span class="sep">|</span>`, `<a href="/json" class="cmd">/json</a>`)

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>echoip</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
html{font:16px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#333;background:#fff}
body{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;max-width:700px;margin:0 auto}
h1{font-size:clamp(2rem,7vw,3.5rem);font-weight:700;letter-spacing:-.03em;word-break:break-all;text-align:center;margin-bottom:6px}
h1 a{color:#111;text-decoration:none}
h1 a:hover{color:#000}
.info{font-size:clamp(.85rem,2.5vw,1.05rem);color:#666;margin-bottom:24px;display:flex;flex-wrap:wrap;gap:4px 16px;justify-content:center}
pre{background:#f6f8fa;border:1px solid #e1e4e8;border-radius:6px;padding:18px;overflow-x:auto;font-size:13px;line-height:1.5;color:#24292f;margin-bottom:20px;width:100%}
code{font-family:"SF Mono","Fira Code","Fira Mono","Roboto Mono",monospace}
.cmds{font-size:13px;line-height:2.2;display:flex;flex-wrap:wrap;align-items:center;gap:2px 6px;justify-content:center;width:100%}
.cmds .prompt{color:#999;user-select:none;font-family:monospace}
.cmds .cmd{color:#333;cursor:pointer;border-radius:3px;padding:1px 5px;font-family:monospace;text-decoration:none}
.cmds .cmd:hover{color:#0969da;background:#ddf4ff}
.cmds .sep{color:#d0d7de;user-select:none;padding:0 2px}
footer{margin-top:24px;font-size:12px;color:#888}
footer a{color:inherit;text-decoration:none}
footer a:hover{color:#0969da;text-decoration:underline}
@media (prefers-color-scheme:dark){
html{color:#e6edf3;background:#0d1117}
h1 a{color:#f0f6fc}
h1 a:hover{color:#fff}
.info{color:#8b949e}
pre{background:#161b22;border-color:#30363d;color:#e6edf3}
.cmds .prompt{color:#6e7681}
.cmds .cmd{color:#c9d1d9}
.cmds .cmd:hover{color:#58a6ff;background:#1f2937}
.cmds .sep{color:#30363d}
footer{color:#6e7681}
footer a:hover{color:#58a6ff}
}
</style>
</head>
<body>
<h1><a href="/">${escapeHTML(ip)}</a></h1>
<div class="info">
${infoItems.join("\n")}
</div>
<pre><code>${escapeHTML(json)}</code></pre>
<div class="cmds">
${cmdItems.join("\n")}
</div>
<footer><a href="https://github.com/lovebai/cf-echoip" target="_blank" rel="noopener noreferrer">GitHub</a></footer>
</body>
</html>`
}
