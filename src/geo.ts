export interface CountryInfo {
  name: string
  iso: string
  isEU: boolean
}

export interface CityInfo {
  name: string
  latitude: number
  longitude: number
  postalCode: string
  timezone: string
  metroCode: number
  regionName: string
  regionCode: string
}

export interface ASNInfo {
  number: number
  organization: string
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

export function extractGeoInfo(cf: Record<string, unknown>): GeoInfo {
  const country = String(cf.country ?? "")
  const latitude = Number(cf.latitude ?? 0)
  const longitude = Number(cf.longitude ?? 0)
  const metroCode = Number(cf.metroCode ?? 0)
  const asn = Number(cf.asn ?? 0)

  return {
    country: {
      name: country,
      iso: country,
      isEU: country ? euCountries.has(country) : false,
    },
    city: {
      name: String(cf.city ?? ""),
      latitude: isNaN(latitude) ? 0 : latitude,
      longitude: isNaN(longitude) ? 0 : longitude,
      postalCode: String(cf.postalCode ?? ""),
      timezone: String(cf.timezone ?? ""),
      metroCode: isNaN(metroCode) ? 0 : metroCode,
      regionName: String(cf.region ?? ""),
      regionCode: String(cf.regionCode ?? ""),
    },
    asn: {
      number: isNaN(asn) ? 0 : asn,
      organization: String(cf.asOrganization ?? ""),
    },
  }
}
