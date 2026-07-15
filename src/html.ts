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
  latitude: number
  longitude: number
  timezone?: string
  asn?: string
  asnOrg?: string
  hostname?: string
  host: string
  json: string
}

export function renderHTML(data: HTMLData): string {
  const { ip, country, city, asn, asnOrg, latitude, longitude, json, host } = data

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${ip} — echoip</title>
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
</style>
</head>
<body>
<h1><a href="/">${ip}</a></h1>
<div class="info">
${country ? `<span>${country}</span>` : ""}
${city ? `<span>${city}</span>` : ""}
${latitude ? `<span>${latitude.toFixed(4)}, ${longitude.toFixed(4)}</span>` : ""}
${asn ? `<span>${asn}</span>` : ""}
${asnOrg ? `<span>${asnOrg}</span>` : ""}
</div>
<pre><code>${json}</code></pre>
<div class="cmds">
<span class="prompt">$</span>
<a href="/" class="cmd">curl ${host}/</a>
<span class="sep">|</span>
<a href="/ip" class="cmd">/ip</a>
${country ? `<span class="sep">|</span><a href="/country" class="cmd">/country</a><a href="/country-iso" class="cmd">/country-iso</a>` : ""}
${city ? `<span class="sep">|</span><a href="/city" class="cmd">/city</a>` : ""}
${asn ? `<span class="sep">|</span><a href="/asn" class="cmd">/asn</a><a href="/asn-org" class="cmd">/asn-org</a>` : ""}
<span class="sep">|</span>
<a href="/json" class="cmd">/json</a>
</div>
</body>
</html>`
}
