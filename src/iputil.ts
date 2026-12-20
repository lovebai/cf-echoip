const IPV4_PART_RE = /^(0|[1-9]\d{0,2})$/
const IPV6_GROUP_RE = /^[0-9a-fA-F]{1,4}$/

function parseIPv4(ip: string): number[] | null {
  const parts = ip.split(".")
  if (parts.length !== 4) return null

  const nums: number[] = []
  for (const part of parts) {
    if (!IPV4_PART_RE.test(part)) return null
    const n = Number(part)
    if (n < 0 || n > 255) return null
    nums.push(n)
  }
  return nums
}

export function expandIPv6(ip: string): string | null {
  if (!ip || !ip.includes(":")) return null

  let input = ip
  // Handle IPv4-mapped / IPv4-embedded IPv6 suffix (e.g. ::ffff:192.0.2.1)
  const lastColon = input.lastIndexOf(":")
  const tail = input.slice(lastColon + 1)
  if (tail.includes(".")) {
    const v4 = parseIPv4(tail)
    if (!v4) return null
    const hi = ((v4[0] << 8) | v4[1]).toString(16)
    const lo = ((v4[2] << 8) | v4[3]).toString(16)
    input = `${input.slice(0, lastColon + 1)}${hi}:${lo}`
  }

  const halves = input.split("::")
  if (halves.length > 2) return null

  const left = halves[0] ? halves[0].split(":") : []
  const right = halves.length === 2 && halves[1] ? halves[1].split(":") : []

  for (const g of left) {
    if (!IPV6_GROUP_RE.test(g)) return null
  }
  for (const g of right) {
    if (!IPV6_GROUP_RE.test(g)) return null
  }

  if (halves.length === 1) {
    if (left.length !== 8) return null
    return left.map((g) => g.toLowerCase().padStart(4, "0")).join(":")
  }

  const missing = 8 - left.length - right.length
  if (missing < 1) return null

  const fill = Array<string>(missing).fill("0000")
  const all = [
    ...left.map((g) => g.toLowerCase().padStart(4, "0")),
    ...fill,
    ...right.map((g) => g.toLowerCase().padStart(4, "0")),
  ]
  return all.join(":")
}

export function isValidIPv4(ip: string): boolean {
  return parseIPv4(ip) !== null
}

export function isValidIPv6(ip: string): boolean {
  return expandIPv6(ip) !== null
}

export function isValidIP(ip: string): boolean {
  return isValidIPv4(ip) || isValidIPv6(ip)
}

export function ipToDecimal(ip: string): string {
  const v4 = parseIPv4(ip)
  if (v4) {
    return (((v4[0] << 24) | (v4[1] << 16) | (v4[2] << 8) | v4[3]) >>> 0).toString()
  }

  const full = expandIPv6(ip)
  if (full) {
    return BigInt("0x" + full.replace(/:/g, "")).toString()
  }

  return ""
}

export function ipToReverseDNS(ip: string): string | null {
  const v4 = parseIPv4(ip)
  if (v4) {
    return `${v4[3]}.${v4[2]}.${v4[1]}.${v4[0]}.in-addr.arpa`
  }

  const full = expandIPv6(ip)
  if (full) {
    const nibbles = full.replace(/:/g, "").split("").reverse().join(".")
    return `${nibbles}.ip6.arpa`
  }

  return null
}
