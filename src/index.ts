import { Router } from "./router.ts"
import { isCLI } from "./useragent.ts"
import {
  handleCLI,
  handleCLICountry,
  handleCLICountryISO,
  handleCLICity,
  handleCLICoordinates,
  handleCLIASN,
  handleCLIASNOrg,
  handleJSON,
  handleHealth,
  handleHead,
  handleOptions,
  handleAdsTxt,
  handleDefault,
  type Env,
} from "./handlers.ts"

export type { Env }

const router = new Router<Env>()

// CORS preflight
router.route("OPTIONS", "*", () => handleOptions())

// Health check & optional ads.txt
router.route("GET", "/health", () => handleHealth())
router.route("GET", "/ads.txt", handleAdsTxt)

// HEAD /
router.route("HEAD", "/", () => handleHead())

// JSON via Accept header -- must come before CLI/default
router.route("GET", "/", handleJSON).accept("application/json")

// JSON via path
router.route("GET", "/json", handleJSON)

// CLI via user-agent detection
router
  .route("GET", "/", handleCLI)
  .matcherFunc((ctx) => isCLI(ctx.request.headers.get("User-Agent") ?? ""))

// CLI via Accept: text/plain
router.route("GET", "/", handleCLI).accept("text/plain")

// CLI /ip
router.route("GET", "/ip", handleCLI)

// Geo endpoints
router.route("GET", "/country", handleCLICountry)
router.route("GET", "/country-iso", handleCLICountryISO)
router.route("GET", "/city", handleCLICity)
router.route("GET", "/coordinates", handleCLICoordinates)
router.route("GET", "/asn", handleCLIASN)
router.route("GET", "/asn-org", handleCLIASNOrg)

// Default browser handler (must be last)
router.route("GET", "/", handleDefault)

export default {
  async fetch(request: Request, env: Env, _ctx?: ExecutionContext): Promise<Response> {
    const cf = ((request as { cf?: Record<string, unknown> }).cf ?? {}) as Record<string, unknown>
    return router.handle(request, env, cf)
  },
}
