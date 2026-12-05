import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { logMcpRequest, requestContext } from "./logger.js";
import { createServer } from "./server.js";

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/" && request.method === "GET") {
      return new Response(
        "Premium Bonds MCP\nConnect to /mcp using Streamable HTTP. Select no authentication. Configure your NS&I holder’s number in a request header or supply it when calling check_prizes.",
      );
    }
    if (url.pathname !== "/mcp") {
      return new Response("Not found", { status: 404 });
    }

    const origin = request.headers.get("origin");
    if (origin !== null && origin !== url.origin) {
      return new Response("Forbidden", { status: 403 });
    }

    if (request.method !== "POST") {
      return new Response(null, { status: 405, headers: { Allow: "POST" } });
    }

    return requestContext.run({ reqId: crypto.randomUUID() }, async () => {
      const startedAt = Date.now();
      let status = 500;
      try {
        const response = await handleMcpRequest(request);
        status = response.status;
        return response;
      } catch {
        return new Response("Internal server error", {
          status,
          headers: { "Cache-Control": "no-store" },
        });
      } finally {
        logMcpRequest(status, Date.now() - startedAt);
      }
    });
  },
};

async function handleMcpRequest(request: Request): Promise<Response> {
  const server = createServer(request.headers.get("Premium-Bonds-Holder-Number"));
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  try {
    await server.connect(transport);
    const response = await transport.handleRequest(request);
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", "no-store");
    return new Response(response.body, { status: response.status, headers });
  } finally {
    await server.close();
  }
}
