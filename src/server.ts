import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { PremiumBondsClient, PremiumBondsError } from "premium-bonds-client";
import { z } from "zod";

export function createServer(): McpServer {
  const server = new McpServer({
    name: "premium-bonds-mcp",
    version: "0.1.0", // x-release-please-version
  });
  server.registerTool(
    "check_prizes",
    {
      description:
        "Check NS&I Premium Bonds winnings for the supplied holder. Amounts are in pence. The all period combines this month and the last six months. Check for partial failures before reporting a total. Use unclaimed separately.",
      inputSchema: {
        holderNumber: z
          .string()
          .trim()
          .min(1)
          .max(64)
          .describe("Your NS&I holder’s number, as text to preserve leading zeroes."),
        period: z
          .enum(["this_month", "last_six_months", "unclaimed", "all"])
          .default("this_month")
          .describe(
            "Use all to combine this month and the last six months, or unclaimed to check unclaimed prizes separately.",
          ),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ holderNumber, period }) => {
      const client = new PremiumBondsClient({ holderNumber });
      try {
        const lookups = {
          this_month: () => client.getThisMonthsDraw(),
          last_six_months: () => client.getLastSixMonths(),
          unclaimed: () => client.getUnclaimedPrizes(),
          all: () => client.getPrizes(),
        };
        const result = await lookups[period]();
        return {
          structuredContent: { ...result },
          content: [{ type: "text", text: JSON.stringify(result) }],
        };
      } catch (error) {
        const reason = error instanceof PremiumBondsError ? error.code : "lookup_failed";
        return {
          isError: true,
          content: [{ type: "text", text: `NS&I prize lookup failed (${reason}).` }],
        };
      }
    },
  );

  return server;
}
