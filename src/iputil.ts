export function ipToDecimal(ip: string): string {
  // IPv4
  const v4 = ip.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (v4) {
    const parts = v4.slice(1).map(Number)
    if (parts.every((p) => p >= 0 && p <= 255)) {
      return ((parts[0] << 24) + (parts[1] << 16) + (parts[2] << 8) + parts[3]).toString()
    }
    return ""
  }

  // IPv6
  if (ip.includes(":")) {
    const full = expandIPv6(ip)
    if (!full) return ""
    const hex = full.replace(/:/g, "")
    const big = BigInt("0x" + hex)
    return big.toString()
  }

  return ""
}

function expandIPv6(ip: string): string | null {
  let parts = ip.split("::")
  if (parts.length > 2) return null

  let left = parts[0].split(":").filter(Boolean)
  let right = parts[1] ? parts[1].split(":").filter(Boolean) : []

  const missing = 8 - left.length - right.length
  if (missing < 0) return null

  const fill = Array(missing).fill("0")
  const all = [...left, ...fill, ...right].map((s) => s.padStart(4, "0"))
  return all.join(":")
}
