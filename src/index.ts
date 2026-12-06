import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { logMcpRequest, requestContext } from "./logger.js";
import { describeMcpMessage, type McpRequestDetails } from "./request-details.js";
import { createServer } from "./server.js";

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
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
      let details: McpRequestDetails | undefined;
      try {
        const response = await handleMcpRequest(request, (message) => {
          details = details ? { method: "batch" } : describeMcpMessage(message);
        });
        status = response.status;
        return response;
      } catch {
        return new Response("Internal server error", {
          status,
          headers: { "Cache-Control": "no-store" },
        });
      } finally {
        logMcpRequest(details ?? { method: "unclassified" }, status, Date.now() - startedAt);
      }
    });
  },
};

async function handleMcpRequest(
  request: Request,
  observeMessage: NonNullable<WebStandardStreamableHTTPServerTransport["onmessage"]>,
): Promise<Response> {
  const server = createServer(request.headers.get("Premium-Bonds-Holder-Number"));
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  try {
    await server.connect(transport);
    const handleMessage = transport.onmessage;
    transport.onmessage = (message, extra) => {
      observeMessage(message, extra);
      handleMessage?.(message, extra);
    };
    const response = await transport.handleRequest(request);
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", "no-store");
    return new Response(response.body, { status: response.status, headers });
  } finally {
    await server.close();
  }
}
