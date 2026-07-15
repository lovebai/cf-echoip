export interface UserAgent {
  product?: string
  version?: string
  comment?: string
  rawValue?: string
}

export function parseUserAgent(s: string): UserAgent {
  const parts = s.split("/", 2)
  let version: string | undefined
  let comment: string | undefined
  if (parts.length > 1 && parts[1].length > 0) {
    const c = parts[1].charCodeAt(0)
    if (c >= 48 && c <= 57) {
      const rest = parts[1].split(" ", 2)
      version = rest[0]
      if (rest.length > 1) comment = rest[1]
    } else {
      comment = parts[1]
    }
  } else {
    const sp = s.split(" ", 2)
    if (sp.length > 1) comment = sp[1]
  }
  return { product: parts[0], version, comment, rawValue: s }
}

const cliProducts = new Set([
  "curl", "HTTPie", "httpie-go", "Wget", "fetch libfetch",
  "Go", "Go-http-client", "ddclient", "Mikrotik", "xh",
])

export function isCLI(ua: string): boolean {
  const parsed = parseUserAgent(ua)
  return cliProducts.has(parsed.product ?? "")
}
