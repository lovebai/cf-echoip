import { parseUserAgent, type UserAgent } from "./useragent.ts"
import { ipToDecimal, ipToReverseDNS, isValidIP } from "./iputil.ts"
import { extractGeoInfo } from "./geo.ts"
import { renderHTML } from "./html.ts"
import type { RouteContext } from "./router.ts"

export interface Env {
  IP_HEADERS?: string
  REVERSE_LOOKUP?: string
  ADS_TXT?: string
}

export type AppContext = RouteContext<Env>

interface IPDetectionResult {
  ip: string
  isCustom: boolean
  error?: string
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

const COMMON_HEADERS: Record<string, string> = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Vary": "Accept, User-Agent",
}

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
}

function getIPHeaders(env: Env): string[] {
  if (!env.IP_HEADERS) return []
  return env.IP_HEADERS.split(",")
    .map((s) => s.trim())
    .filter(Boolean)
}

function detectClientIP(request: Request, headers: string[]): string {
  for (const h of headers) {
    const val = request.headers.get(h)
    if (!val) continue
    if (h.toLowerCase() === "x-forwarded-for") {
      const idx = val.indexOf(",")
      const candidate = (idx > 0 ? val.substring(0, idx) : val).trim()
      if (isValidIP(candidate)) return candidate
    } else {
      const candidate = val.trim()
      if (isValidIP(candidate)) return candidate
    }
  }

  const cfIP = request.headers.get("CF-Connecting-IP")?.trim()
  if (cfIP && isValidIP(cfIP)) return cfIP

  return "127.0.0.1"
}

export function detectIP(ctx: AppContext): IPDetectionResult {
  const clientIP = detectClientIP(ctx.request, getIPHeaders(ctx.env))
  const custom = ctx.url.searchParams.get("ip")?.trim()

  if (custom) {
    if (!isValidIP(custom)) {
      return { ip: "", isCustom: true, error: "Invalid IP address" }
    }
    return { ip: custom, isCustom: custom !== clientIP }
  }

  return { ip: clientIP, isCustom: false }
}

async function reverseLookup(ip: string): Promise<string | undefined> {
  const ptrName = ipToReverseDNS(ip)
  if (!ptrName) return undefined

  try {
    const res = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(ptrName)}&type=PTR`,
      {
        headers: { Accept: "application/dns-json" },
        signal: AbortSignal.timeout(2000),
      },
    )
    if (!res.ok) return undefined
    const payload = (await res.json()) as {
      Answer?: Array<{ type?: number; data?: string }>
    }
    const answer = payload.Answer?.find((a) => a.type === 12 && typeof a.data === "string")
    if (!answer?.data) return undefined
    return answer.data.replace(/\.$/, "") || undefined
  } catch {
    return undefined
  }
}

async function buildResponseData(
  ctx: AppContext,
  detected: IPDetectionResult,
  options: { includeUA?: boolean; includeReverse?: boolean } = {},
): Promise<ResponseData> {
  const { ip, isCustom } = detected
  const ipDecimal = ipToDecimal(ip)

  // request.cf only describes the connecting client's IP; do not attach it to an arbitrary ?ip= query
  const geo = isCustom ? undefined : extractGeoInfo(ctx.cf)

  const data: ResponseData = {
    ip,
    ipDecimal,
    countryEU: geo?.country.isEU ?? false,
  }

  if (geo) {
    if (geo.country.name) data.country = geo.country.name
    if (geo.country.iso) data.countryISO = geo.country.iso
    if (geo.city.name) data.city = geo.city.name
    if (geo.city.regionName) data.regionName = geo.city.regionName
    if (geo.city.regionCode) data.regionCode = geo.city.regionCode
    if (geo.city.metroCode !== undefined) data.metroCode = geo.city.metroCode
    if (geo.city.postalCode) data.postalCode = geo.city.postalCode
    if (geo.city.latitude !== undefined) data.latitude = geo.city.latitude
    if (geo.city.longitude !== undefined) data.longitude = geo.city.longitude
    if (geo.city.timezone) data.timezone = geo.city.timezone
    if (geo.asn.number !== undefined) data.asn = `AS${geo.asn.number}`
    if (geo.asn.organization) data.asnOrg = geo.asn.organization
  }

  if (options.includeReverse && ctx.env.REVERSE_LOOKUP) {
    data.hostname = await reverseLookup(ip)
  }

  if (options.includeUA) {
    const rawUA = ctx.request.headers.get("User-Agent") ?? ""
    if (rawUA) data.userAgent = parseUserAgent(rawUA)
  }

  return data
}

export function toJSONPayload(data: ResponseData): Record<string, unknown> {
  const out: Record<string, unknown> = {
    ip: data.ip,
    ip_decimal: data.ipDecimal,
  }
  if (data.country) out.country = data.country
  if (data.countryISO) out.country_iso = data.countryISO
  out.country_eu = data.countryEU
  if (data.regionName) out.region_name = data.regionName
  if (data.regionCode) out.region_code = data.regionCode
  if (data.metroCode !== undefined) out.metro_code = data.metroCode
  if (data.postalCode) out.zip_code = data.postalCode
  if (data.city) out.city = data.city
  if (data.latitude !== undefined) out.latitude = data.latitude
  if (data.longitude !== undefined) out.longitude = data.longitude
  if (data.timezone) out.time_zone = data.timezone
  if (data.asn) out.asn = data.asn
  if (data.asnOrg) out.asn_org = data.asnOrg
  if (data.hostname) out.hostname = data.hostname
  if (data.userAgent?.rawValue) {
    const ua: Record<string, string> = {}
    if (data.userAgent.product) ua.product = data.userAgent.product
    if (data.userAgent.version) ua.version = data.userAgent.version
    if (data.userAgent.comment) ua.comment = data.userAgent.comment
    ua.raw_value = data.userAgent.rawValue
    out.user_agent = ua
  }
  return out
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      ...COMMON_HEADERS,
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
    },
  })
}

function textResponse(text: string, status = 200): Response {
  return new Response(text + "\n", {
    status,
    headers: {
      ...COMMON_HEADERS,
      ...CORS_HEADERS,
      "Content-Type": "text/plain; charset=utf-8",
    },
  })
}

export function handleCLI(ctx: AppContext): Response {
  const detected = detectIP(ctx)
  if (detected.error) return textResponse(detected.error, 400)
  return textResponse(detected.ip)
}

export async function handleCLICountry(ctx: AppContext): Promise<Response> {
  const detected = detectIP(ctx)
  if (detected.error) return textResponse(detected.error, 400)
  const data = await buildResponseData(ctx, detected)
  return textResponse(data.country ?? "")
}

export async function handleCLICountryISO(ctx: AppContext): Promise<Response> {
  const detected = detectIP(ctx)
  if (detected.error) return textResponse(detected.error, 400)
  const data = await buildResponseData(ctx, detected)
  return textResponse(data.countryISO ?? "")
}

export async function handleCLICity(ctx: AppContext): Promise<Response> {
  const detected = detectIP(ctx)
  if (detected.error) return textResponse(detected.error, 400)
  const data = await buildResponseData(ctx, detected)
  return textResponse(data.city ?? "")
}

export async function handleCLICoordinates(ctx: AppContext): Promise<Response> {
  const detected = detectIP(ctx)
  if (detected.error) return textResponse(detected.error, 400)
  const data = await buildResponseData(ctx, detected)
  if (data.latitude === undefined || data.longitude === undefined) {
    return textResponse("")
  }
  return textResponse(`${data.latitude.toFixed(6)},${data.longitude.toFixed(6)}`)
}

export async function handleCLIASN(ctx: AppContext): Promise<Response> {
  const detected = detectIP(ctx)
  if (detected.error) return textResponse(detected.error, 400)
  const data = await buildResponseData(ctx, detected)
  return textResponse(data.asn ?? "")
}

export async function handleCLIASNOrg(ctx: AppContext): Promise<Response> {
  const detected = detectIP(ctx)
  if (detected.error) return textResponse(detected.error, 400)
  const data = await buildResponseData(ctx, detected)
  return textResponse(data.asnOrg ?? "")
}

export async function handleJSON(ctx: AppContext): Promise<Response> {
  const detected = detectIP(ctx)
  if (detected.error) return jsonResponse({ error: detected.error }, 400)
  const data = await buildResponseData(ctx, detected, {
    includeUA: true,
    includeReverse: true,
  })
  return jsonResponse(toJSONPayload(data))
}

export function handleHealth(): Response {
  return jsonResponse({ status: "OK" })
}

export function handleHead(): Response {
  return new Response(null, {
    status: 204,
    headers: {
      ...COMMON_HEADERS,
      ...CORS_HEADERS,
    },
  })
}

export function handleOptions(): Response {
  return new Response(null, {
    status: 204,
    headers: {
      ...CORS_HEADERS,
      "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
      "Access-Control-Allow-Headers": "Accept, Content-Type",
      "Access-Control-Max-Age": "86400",
    },
  })
}

export function handleAdsTxt(ctx: AppContext): Response {
  const adsTxt = ctx.env.ADS_TXT?.trim()
  if (!adsTxt) {
    return new Response("404 page not found\n", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
      },
    })
  }
  return new Response(adsTxt, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
    },
  })
}

export async function handleDefault(ctx: AppContext): Promise<Response> {
  const detected = detectIP(ctx)
  if (detected.error) return textResponse(detected.error, 400)

  const data = await buildResponseData(ctx, detected, {
    includeUA: true,
    includeReverse: true,
  })
  const json = JSON.stringify(toJSONPayload(data), null, 2)
  const host = ctx.request.headers.get("Host") ?? ctx.url.host ?? "echoip.local"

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
    latitude: data.latitude,
    longitude: data.longitude,
    timezone: data.timezone,
    asn: data.asn,
    asnOrg: data.asnOrg,
    hostname: data.hostname,
    host,
    json,
  })

  return new Response(html, {
    headers: {
      ...COMMON_HEADERS,
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
    },
  })
}
