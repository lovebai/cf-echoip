export interface UserAgent {
  product?: string
  version?: string
  comment?: string
  rawValue?: string
}

function splitOnce(s: string, sep: string): [string, string | undefined] {
  const idx = s.indexOf(sep)
  if (idx === -1) return [s, undefined]
  return [s.slice(0, idx), s.slice(idx + sep.length)]
}

export function parseUserAgent(s: string): UserAgent {
  const [first, afterSlash] = splitOnce(s, "/")
  let product = first
  let version: string | undefined
  let comment: string | undefined

  if (afterSlash !== undefined && afterSlash.length > 0) {
    const c = afterSlash.charCodeAt(0)
    if (c >= 48 && c <= 57) {
      const [ver, rest] = splitOnce(afterSlash, " ")
      version = ver
      if (rest !== undefined && rest.length > 0) comment = rest
    } else {
      comment = afterSlash
    }
  } else if (afterSlash === undefined) {
    const [head, rest] = splitOnce(s, " ")
    product = head
    if (rest !== undefined && rest.length > 0) comment = rest
  }

  return {
    product: product || undefined,
    version,
    comment,
    rawValue: s,
  }
}

const cliProducts = new Set([
  "curl",
  "httpie",
  "httpie-go",
  "wget",
  "fetch libfetch",
  "go",
  "go-http-client",
  "ddclient",
  "mikrotik",
  "xh",
  "windowspowershell",
  "powershell",
])

export function isCLI(ua: string): boolean {
  const parsed = parseUserAgent(ua)
  const product = parsed.product?.toLowerCase() ?? ""
  return cliProducts.has(product)
}
