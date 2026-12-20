import test from "node:test"
import assert from "node:assert/strict"
import worker from "../src/index.ts"
import { ipToDecimal, ipToReverseDNS, isValidIP, expandIPv6 } from "../src/iputil.ts"
import { parseUserAgent, isCLI } from "../src/useragent.ts"
import { extractGeoInfo } from "../src/geo.ts"
import { renderHTML } from "../src/html.ts"
import { acceptsMediaType } from "../src/router.ts"

function makeRequest(
  url: string,
  init: RequestInit = {},
  cf: Record<string, unknown> = {},
): Request {
  const req = new Request(url, init)
  Object.defineProperty(req, "cf", { value: cf, configurable: true })
  return req
}

test("iputil: IPv4 decimal conversion handles high octets without signed overflow", () => {
  assert.equal(ipToDecimal("203.0.113.1"), "3405803777")
  assert.equal(ipToDecimal("255.255.255.255"), "4294967295")
  assert.equal(ipToDecimal("0.0.0.0"), "0")
  assert.equal(ipToDecimal("127.0.0.1"), "2130706433")
  assert.equal(ipToDecimal("128.0.0.1"), "2147483649")
})

test("iputil: IPv4 validation rejects malformed inputs", () => {
  assert.equal(isValidIP("01.2.3.4"), false)
  assert.equal(isValidIP("256.0.0.1"), false)
  assert.equal(isValidIP("1.2.3"), false)
  assert.equal(isValidIP("<script>alert(1)</script>"), false)
})

test("iputil: IPv6 expansion, decimal, and validation", () => {
  assert.equal(expandIPv6("::1"), "0000:0000:0000:0000:0000:0000:0000:0001")
  assert.equal(ipToDecimal("::1"), "1")
  assert.equal(expandIPv6("::ffff:192.0.2.1"), "0000:0000:0000:0000:0000:ffff:c000:0201")
  assert.equal(isValidIP("2001:db8::1"), true)
  assert.equal(isValidIP("1:2:3"), false)
  assert.equal(isValidIP("foo:bar"), false)
  assert.equal(ipToDecimal("foo:bar"), "")
})

test("iputil: reverse DNS formatting", () => {
  assert.equal(ipToReverseDNS("203.0.113.1"), "1.113.0.203.in-addr.arpa")
  assert.equal(
    ipToReverseDNS("::1"),
    "1.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.ip6.arpa",
  )
  assert.equal(ipToReverseDNS("invalid"), null)
})

test("useragent: preserves full comment without truncation and detects CLI", () => {
  const ua = parseUserAgent(
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0",
  )
  assert.equal(ua.product, "Mozilla")
  assert.equal(ua.version, "5.0")
  assert.equal(ua.comment, "(Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0")

  assert.equal(isCLI("curl/8.4.0"), true)
  assert.equal(isCLI("HTTPie/3.2.2"), true)
  assert.equal(isCLI("Mozilla/5.0"), false)
})

test("geo: resolves full country name and preserves zero coordinates", () => {
  const geo = extractGeoInfo({
    country: "DE",
    city: "",
    latitude: "0",
    longitude: "0",
    asn: 15169,
    asOrganization: "Google LLC",
  })
  assert.equal(geo.country.iso, "DE")
  assert.equal(geo.country.name, "Germany")
  assert.equal(geo.country.isEU, true)
  assert.equal(geo.city.latitude, 0)
  assert.equal(geo.city.longitude, 0)
  assert.equal(geo.asn.number, 15169)
})

test("router: Accept header negotiation supports parameters and multiple types", () => {
  assert.equal(acceptsMediaType("application/json; charset=utf-8", "application/json"), true)
  assert.equal(acceptsMediaType("application/json, */*;q=0.8", "application/json"), true)
  assert.equal(acceptsMediaType("application/json;q=0", "application/json"), false)
  assert.equal(acceptsMediaType("text/html, */*;q=0.8", "application/json"), false)
})

test("html: title omits IP address and escapes all dynamic values", () => {
  const html = renderHTML({
    ip: "203.0.113.1",
    ipDecimal: "3405803777",
    country: "United States",
    countryISO: "US",
    countryEU: false,
    latitude: 0,
    longitude: 0,
    host: 'example.com"><script>alert(1)</script>',
    json: '{"ua":"</pre><script>alert(2)</script>"}',
  })
  assert.match(html, /<title>echoip<\/title>/)
  assert.doesNotMatch(html, /<title>.*203\.0\.113\.1.*<\/title>/)
  assert.doesNotMatch(html, /<script>/)
  assert.match(html, /0\.0000, 0\.0000/)
  assert.doesNotMatch(html, /href="\/(ip|country|country-iso|city|coordinates|asn|asn-org)"/)
  assert.match(html, /href="https:\/\/github\.com\/lovebai\/cf-echoip"/)
})

test("worker: end-to-end routing, XSS protection, CORS, and custom ?ip handling", async () => {
  const cf = {
    country: "US",
    city: "Ashburn",
    region: "Virginia",
    regionCode: "VA",
    latitude: "39.03",
    longitude: "-77.5",
    timezone: "America/New_York",
    asn: 15169,
    asOrganization: "Google LLC",
  }

  // Browser HTML response
  const htmlRes = await worker.fetch(
    makeRequest(
      "https://ip.example.com/",
      { headers: { "CF-Connecting-IP": "203.0.113.1", "User-Agent": "Mozilla/5.0" } },
      cf,
    ),
    {},
  )
  assert.equal(htmlRes.status, 200)
  assert.equal(htmlRes.headers.get("Content-Type"), "text/html; charset=utf-8")
  assert.equal(htmlRes.headers.get("Cache-Control"), "no-store")
  assert.equal(htmlRes.headers.get("Vary"), "Accept, User-Agent")
  const htmlBody = await htmlRes.text()
  assert.match(htmlBody, /<title>echoip<\/title>/)
  assert.match(htmlBody, /&quot;ip_decimal&quot;: &quot;3405803777&quot;/)
  assert.match(htmlBody, /&quot;country&quot;: &quot;United States&quot;/)

  // Accept header with parameters -> JSON
  const jsonRes = await worker.fetch(
    makeRequest(
      "https://ip.example.com/",
      {
        headers: {
          "CF-Connecting-IP": "203.0.113.1",
          "Accept": "application/json; charset=utf-8",
        },
      },
      cf,
    ),
    {},
  )
  assert.equal(jsonRes.status, 200)
  const jsonBody = (await jsonRes.json()) as Record<string, unknown>
  assert.equal(jsonBody.ip, "203.0.113.1")
  assert.equal(jsonBody.ip_decimal, "3405803777")
  assert.equal(jsonBody.country, "United States")
  assert.equal(jsonBody.country_iso, "US")

  // Invalid ?ip= rejected with 400 (blocks reflected XSS)
  const badRes = await worker.fetch(
    makeRequest("https://ip.example.com/?ip=<script>alert(1)</script>", {}, cf),
    {},
  )
  assert.equal(badRes.status, 400)

  // Custom ?ip= does not leak client's request.cf geo data
  const customRes = await worker.fetch(
    makeRequest(
      "https://ip.example.com/json?ip=8.8.8.8",
      { headers: { "CF-Connecting-IP": "203.0.113.1" } },
      cf,
    ),
    {},
  )
  assert.equal(customRes.status, 200)
  const customBody = (await customRes.json()) as Record<string, unknown>
  assert.equal(customBody.ip, "8.8.8.8")
  assert.equal(customBody.ip_decimal, "134744072")
  assert.equal(customBody.country, undefined)
  assert.equal(customBody.city, undefined)
  assert.equal(customBody.asn, undefined)

  // CORS preflight
  const optRes = await worker.fetch(
    makeRequest("https://ip.example.com/json", { method: "OPTIONS" }),
    {},
  )
  assert.equal(optRes.status, 204)
  assert.equal(optRes.headers.get("Access-Control-Allow-Origin"), "*")

  // /ads.txt configurable via env
  const ads404 = await worker.fetch(makeRequest("https://ip.example.com/ads.txt"), {})
  assert.equal(ads404.status, 404)

  const ads200 = await worker.fetch(makeRequest("https://ip.example.com/ads.txt"), {
    ADS_TXT: "google.com, pub-123, DIRECT, abc",
  })
  assert.equal(ads200.status, 200)
  assert.equal(await ads200.text(), "google.com, pub-123, DIRECT, abc")

  // Removed standalone endpoints return 404
  for (const path of [
    "/ip",
    "/country",
    "/country-iso",
    "/city",
    "/coordinates",
    "/asn",
    "/asn-org",
  ]) {
    const res = await worker.fetch(makeRequest(`https://ip.example.com${path}`), {})
    assert.equal(res.status, 404, `${path} should return 404`)
  }
})
