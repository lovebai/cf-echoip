export interface Route {
  method: string
  path: string
  prefix: boolean
  handler: (req: Request) => Response | Promise<Response>
  matchers: Array<(req: Request) => boolean>
  headerMatchers: Array<{ header: string; value: string }>
}

export class Router {
  private routes: Route[] = []

  route(method: string, path: string, handler: Route["handler"]): RouteBuilder {
    const r: Route = { method, path, prefix: false, handler, matchers: [], headerMatchers: [] }
    this.routes.push(r)
    return new RouteBuilder(r)
  }

  routePrefix(method: string, path: string, handler: Route["handler"]): RouteBuilder {
    const r: Route = { method, path, prefix: true, handler, matchers: [], headerMatchers: [] }
    this.routes.push(r)
    return new RouteBuilder(r)
  }

  handle(request: Request): Response | Promise<Response> {
    const url = new URL(request.url)
    for (const route of this.routes) {
      if (request.method !== route.method) continue

      if (route.prefix) {
        if (!url.pathname.startsWith(route.path)) continue
      } else {
        if (route.path !== url.pathname) continue
      }

      if (route.headerMatchers.some((m) => request.headers.get(m.header) !== m.value)) continue
      if (route.matchers.some((m) => !m(request))) continue

      return route.handler(request)
    }
    return new Response("404 page not found", { status: 404 })
  }
}

export class RouteBuilder {
  constructor(private route: Route) {}

  header(name: string, value: string): this {
    this.route.headerMatchers.push({ header: name, value })
    return this
  }

  matcherFunc(fn: (req: Request) => boolean): this {
    this.route.matchers.push(fn)
    return this
  }
}
