export interface CountryInfo {
  name?: string
  iso?: string
  isEU: boolean
}

export interface CityInfo {
  name?: string
  latitude?: number
  longitude?: number
  postalCode?: string
  timezone?: string
  metroCode?: number
  regionName?: string
  regionCode?: string
}

export interface ASNInfo {
  number?: number
  organization?: string
}

export interface GeoInfo {
  country: CountryInfo
  city: CityInfo
  asn: ASNInfo
}

const euCountries = new Set([
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR",
  "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL",
  "PL", "PT", "RO", "SK", "SI", "ES", "SE",
])

const regionNames =
  typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function"
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : undefined

function parseOptionalString(val: unknown): string | undefined {
  if (typeof val !== "string") return undefined
  const trimmed = val.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

function parseOptionalNumber(val: unknown): number | undefined {
  if (val === undefined || val === null || val === "") return undefined
  const num = Number(val)
  return Number.isFinite(num) ? num : undefined
}

function resolveCountryName(iso: string): string {
  if (!regionNames || !/^[A-Z]{2}$/.test(iso)) return iso
  try {
    return regionNames.of(iso) ?? iso
  } catch {
    return iso
  }
}

export function extractGeoInfo(cf: Record<string, unknown>): GeoInfo {
  const rawCountry = parseOptionalString(cf.country)?.toUpperCase()
  const countryISO = rawCountry && rawCountry !== "XX" ? rawCountry : undefined
  const countryName = countryISO ? resolveCountryName(countryISO) : undefined

  const latitude = parseOptionalNumber(cf.latitude)
  const longitude = parseOptionalNumber(cf.longitude)
  const metroCode = parseOptionalNumber(cf.metroCode)
  const asn = parseOptionalNumber(cf.asn)

  return {
    country: {
      name: countryName,
      iso: countryISO,
      isEU: countryISO ? euCountries.has(countryISO) : false,
    },
    city: {
      name: parseOptionalString(cf.city),
      latitude,
      longitude,
      postalCode: parseOptionalString(cf.postalCode),
      timezone: parseOptionalString(cf.timezone),
      metroCode,
      regionName: parseOptionalString(cf.region),
      regionCode: parseOptionalString(cf.regionCode),
    },
    asn: {
      number: asn && asn > 0 ? asn : undefined,
      organization: parseOptionalString(cf.asOrganization),
    },
  }
}
