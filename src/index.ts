import { Router } from "./router"
import { isCLI } from "./useragent"
import {
  handleCLI, handleCLICountry, handleCLICountryISO, handleCLICity,
  handleCLICoordinates, handleCLIASN, handleCLIASNOrg,
  handleJSON, handleHealth, handleHead, handlePort, handleDefault,
  Env,
} from "./handlers"

export { Env }

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const r = new Router()
    const cf = ((request as { cf?: Record<string, unknown> }).cf ?? {}) as Record<string, unknown>

    // Health check
    r.route("GET", "/health", () => handleHealth())

    r.route("GET", "/ads.txt", () => new Response(
      "google.com, pub-4567337816406467, DIRECT, f08c47fec0942fa0",
      { headers: { "Content-Type": "text/plain; charset=utf-8" } },
    ))

    // HEAD /
    r.route("HEAD", "/", () => handleHead())

    // JSON via Accept header -- must come before CLI/default
    r.route("GET", "/", () => handleJSON(request, env, cf))
      .header("Accept", "application/json")

    // JSON via path
    r.route("GET", "/json", () => handleJSON(request, env, cf))

    // CLI via user-agent detection
    r.route("GET", "/", () => handleCLI(request, env, cf))
      .matcherFunc((req) => isCLI(req.headers.get("User-Agent") ?? ""))

    // CLI via Accept: text/plain
    r.route("GET", "/", () => handleCLI(request, env, cf))
      .header("Accept", "text/plain")

    // CLI /ip
    r.route("GET", "/ip", () => handleCLI(request, env, cf))

    // Geo endpoints
    r.route("GET", "/country", () => handleCLICountry(request, env, cf))
    r.route("GET", "/country-iso", () => handleCLICountryISO(request, env, cf))
    r.route("GET", "/city", () => handleCLICity(request, env, cf))
    r.route("GET", "/coordinates", () => handleCLICoordinates(request, env, cf))
    r.route("GET", "/asn", () => handleCLIASN(request, env, cf))
    r.route("GET", "/asn-org", () => handleCLIASNOrg(request, env, cf))

    // Port checking
    if (env.PORT_CHECK) {
      r.routePrefix("GET", "/port/", () => handlePort(request, env, cf))
    }

    // Default browser handler (must be last)
    r.route("GET", "/", () => handleDefault(request, env, cf))

    return r.handle(request)
  },
}
