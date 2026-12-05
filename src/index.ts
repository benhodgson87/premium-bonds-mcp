import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { PremiumBondsClient, PremiumBondsError } from "premium-bonds-client";
import { z } from "zod";

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/" && request.method === "GET") {
      return new Response("Premium Bonds MCP\nConnect to /mcp using Streamable HTTP. Select no authentication. Supply your NS&I holder’s number when calling check_prizes.");
    }
    if (url.pathname !== "/mcp") return new Response("Not found", { status: 404 });
    const origin = request.headers.get("origin");
    if (origin !== null && origin !== url.origin) return new Response("Forbidden", { status: 403 });
    if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } });

    const server = new McpServer({ name: "premium-bonds-mcp", version: "0.1.0" });
    server.registerTool("check_prizes", {
      description: "Check NS&I Premium Bonds winnings for the supplied holder. Amounts are in pence. For all periods, inspect checks for partial failures before reporting totals.",
      inputSchema: {
        holderNumber: z.string().trim().min(1).max(64).describe("Your NS&I holder’s number, as text to preserve leading zeroes."),
        period: z.enum(["this_month", "last_six_months", "unclaimed", "all"]).default("this_month")
      },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true }
    }, async ({ holderNumber, period }) => {
      const client = new PremiumBondsClient({ holderNumber });
      try {
        const methods = {
          this_month: () => client.getThisMonthsDraw(),
          last_six_months: () => client.getLastSixMonths(),
          unclaimed: () => client.getUnclaimedPrizes(),
          all: () => client.getPrizes()
        };
        const result = await methods[period]();
        return { structuredContent: { ...result }, content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        const reason = error instanceof PremiumBondsError ? error.code : "lookup_failed";
        return { isError: true, content: [{ type: "text", text: "NS&I prize lookup failed (" + reason + ")." }] };
      }
    });
    const transport = new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true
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
};
