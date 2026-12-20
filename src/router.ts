export interface RouteContext<TEnv = unknown> {
  request: Request
  url: URL
  env: TEnv
  cf: Record<string, unknown>
}

export type RouteHandler<TEnv = unknown> = (
  ctx: RouteContext<TEnv>,
) => Response | Promise<Response>

export interface Route<TEnv = unknown> {
  method: string
  path: string
  handler: RouteHandler<TEnv>
  matchers: Array<(ctx: RouteContext<TEnv>) => boolean>
}

export function acceptsMediaType(acceptHeader: string | null, target: string): boolean {
  if (!acceptHeader) return false
  const normalizedTarget = target.toLowerCase()

  for (const part of acceptHeader.split(",")) {
    const [rawType, ...params] = part.split(";")
    const mediaType = rawType.trim().toLowerCase()
    if (mediaType !== normalizedTarget) continue

    let q = 1
    for (const param of params) {
      const [k, v] = param.split("=")
      if (k?.trim().toLowerCase() === "q" && v !== undefined) {
        const parsed = Number(v.trim())
        if (Number.isFinite(parsed)) q = parsed
      }
    }
    if (q > 0) return true
  }

  return false
}

export class Router<TEnv = unknown> {
  private routes: Route<TEnv>[] = []

  route(method: string, path: string, handler: RouteHandler<TEnv>): RouteBuilder<TEnv> {
    const r: Route<TEnv> = { method, path, handler, matchers: [] }
    this.routes.push(r)
    return new RouteBuilder(r)
  }

  handle(
    request: Request,
    env: TEnv,
    cf: Record<string, unknown> = {},
  ): Response | Promise<Response> {
    const url = new URL(request.url)
    const ctx: RouteContext<TEnv> = { request, url, env, cf }

    for (const route of this.routes) {
      if (route.method !== "*" && request.method !== route.method) continue
      if (route.path !== "*" && route.path !== url.pathname) continue
      if (route.matchers.some((m) => !m(ctx))) continue

      return route.handler(ctx)
    }

    return new Response("404 page not found\n", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
      },
    })
  }
}

export class RouteBuilder<TEnv = unknown> {
  private route: Route<TEnv>

  constructor(route: Route<TEnv>) {
    this.route = route
  }

  accept(mediaType: string): this {
    this.route.matchers.push((ctx) =>
      acceptsMediaType(ctx.request.headers.get("Accept"), mediaType),
    )
    return this
  }

  matcherFunc(fn: (ctx: RouteContext<TEnv>) => boolean): this {
    this.route.matchers.push(fn)
    return this
  }
}
