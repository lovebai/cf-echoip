import { parseUserAgent, UserAgent } from "./useragent"
import { ipToDecimal } from "./iputil"
import { extractGeoInfo, GeoInfo } from "./geo"
import { renderHTML } from "./html"

export interface Env {
  IP_HEADERS?: string
  PORT_CHECK?: string
  REVERSE_LOOKUP?: string
}

function getIPHeaders(env: Env): string[] {
  if (env.IP_HEADERS) {
    return env.IP_HEADERS.split(",").map((s) => s.trim())
  }
  return []
}

function detectIP(request: Request, headers: string[], allowCustom: boolean): string {
  const url = new URL(request.url)

  if (allowCustom) {
    const custom = url.searchParams.get("ip")
    if (custom) return custom
  }

  for (const h of headers) {
    const val = request.headers.get(h)
    if (val) {
      if (h.toLowerCase() === "x-forwarded-for") {
        const idx = val.indexOf(",")
        return idx > 0 ? val.substring(0, idx).trim() : val.trim()
      }
      return val
    }
  }

  const cfIP = request.headers.get("CF-Connecting-IP")
  if (cfIP) return cfIP

  return "127.0.0.1"
}

interface ResponseData {
  ip: string
  ipDecimal: string
  country?: string
  countryISO?: string
  countryEU: boolean
  regionName?: string
  regionCode?: string
  metroCode?: number
  postalCode?: string
  city?: string
  latitude?: number
  longitude?: number
  timezone?: string
  asn?: string
  asnOrg?: string
  hostname?: string
  userAgent?: UserAgent
}

function buildResponseData(request: Request, env: Env, cf: Record<string, unknown>): ResponseData {
  const ip = detectIP(request, getIPHeaders(env), true)
  const ipDecimal = ipToDecimal(ip)
  const ua = parseUserAgent(request.headers.get("User-Agent") ?? "")

  let geo: GeoInfo | undefined
  try {
    geo = extractGeoInfo(cf)
  } catch {}

  const data: ResponseData = {
    ip,
    ipDecimal,
    countryEU: geo?.country.isEU ?? false,
  }

  if (geo?.country.name) {
    data.country = geo.country.name
    data.countryISO = geo.country.iso
  }
  if (geo?.city.name) {
    data.city = geo.city.name
    data.regionName = geo.city.regionName
    data.regionCode = geo.city.regionCode
    data.metroCode = geo.city.metroCode
    data.postalCode = geo.city.postalCode
    data.latitude = geo.city.latitude
    data.longitude = geo.city.longitude
    data.timezone = geo.city.timezone
  }
  if (geo?.asn.number) {
    data.asn = `AS${geo.asn.number}`
    data.asnOrg = geo.asn.organization
  }

  if (env.REVERSE_LOOKUP) {
    data.hostname = ip
  }

  data.userAgent = ua

  return data
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { "Content-Type": "application/json" },
  })
}

function textResponse(text: string, status = 200): Response {
  return new Response(text + "\n", {
    status,
    headers: { "Content-Type": "text/plain" },
  })
}

export function handleCLI(request: Request, env: Env, cf: Record<string, unknown>): Response {
  const ip = detectIP(request, getIPHeaders(env), true)
  return textResponse(ip)
}

export function handleCLICountry(request: Request, env: Env, cf: Record<string, unknown>): Response {
  const data = buildResponseData(request, env, cf)
  return textResponse(data.country ?? "")
}

export function handleCLICountryISO(request: Request, env: Env, cf: Record<string, unknown>): Response {
  const data = buildResponseData(request, env, cf)
  return textResponse(data.countryISO ?? "")
}

export function handleCLICity(request: Request, env: Env, cf: Record<string, unknown>): Response {
  const data = buildResponseData(request, env, cf)
  return textResponse(data.city ?? "")
}

export function handleCLICoordinates(request: Request, env: Env, cf: Record<string, unknown>): Response {
  const data = buildResponseData(request, env, cf)
  const lat = data.latitude?.toFixed(6) ?? "0.000000"
  const lon = data.longitude?.toFixed(6) ?? "0.000000"
  return textResponse(`${lat},${lon}`)
}

export function handleCLIASN(request: Request, env: Env, cf: Record<string, unknown>): Response {
  const data = buildResponseData(request, env, cf)
  return textResponse(data.asn ?? "")
}

export function handleCLIASNOrg(request: Request, env: Env, cf: Record<string, unknown>): Response {
  const data = buildResponseData(request, env, cf)
  return textResponse(data.asnOrg ?? "")
}

export function handleJSON(request: Request, env: Env, cf: Record<string, unknown>): Response {
  const data = buildResponseData(request, env, cf)

  const out: Record<string, unknown> = {
    ip: data.ip,
    ip_decimal: data.ipDecimal,
  }
  if (data.country) out.country = data.country
  if (data.countryISO) out.country_iso = data.countryISO
  out.country_eu = data.countryEU
  if (data.regionName) out.region_name = data.regionName
  if (data.regionCode) out.region_code = data.regionCode
  if (data.metroCode) out.metro_code = data.metroCode
  if (data.postalCode) out.zip_code = data.postalCode
  if (data.city) out.city = data.city
  if (data.latitude) out.latitude = data.latitude
  if (data.longitude) out.longitude = data.longitude
  if (data.timezone) out.time_zone = data.timezone
  if (data.asn) out.asn = data.asn
  if (data.asnOrg) out.asn_org = data.asnOrg
  if (data.hostname) out.hostname = data.hostname
  if (data.userAgent?.rawValue) out.user_agent = data.userAgent

  return jsonResponse(out)
}

export function handleHealth(): Response {
  return jsonResponse({ status: "OK" })
}

export function handleHead(): Response {
  return new Response(null, { status: 204 })
}

export function handlePort(request: Request, env: Env, cf: Record<string, unknown>): Response {
  const url = new URL(request.url)
  const portStr = url.pathname.replace("/port/", "").split("/")[0]
  const port = parseInt(portStr, 10)

  if (isNaN(port) || port < 1 || port > 65535) {
    return jsonResponse({ error: `invalid port: ${portStr}` }, 400)
  }

  const ip = detectIP(request, getIPHeaders(env), false)
  const reachable = false

  return jsonResponse({ ip, port, reachable })
}

export function handleDefault(request: Request, env: Env, cf: Record<string, unknown>): Response {
  const data = buildResponseData(request, env, cf)
  const json = JSON.stringify(data, null, 2)
  const host = request.headers.get("Host") ?? "echoip.local"

  const html = renderHTML({
    ip: data.ip,
    ipDecimal: data.ipDecimal,
    country: data.country,
    countryISO: data.countryISO,
    countryEU: data.countryEU,
    regionName: data.regionName,
    regionCode: data.regionCode,
    postalCode: data.postalCode,
    city: data.city,
    latitude: data.latitude ?? 0,
    longitude: data.longitude ?? 0,
    timezone: data.timezone,
    asn: data.asn,
    asnOrg: data.asnOrg,
    hostname: data.hostname,
    host,
    json,
  })

  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  })
}
