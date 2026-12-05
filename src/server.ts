import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { PremiumBondsClient, PremiumBondsError } from "premium-bonds-client";
import { z } from "zod";
import { logPrizeLookup } from "./logger.js";

const serverVersion = "0.2.0"; // x-release-please-version

const holderNumberSchema = z.string().trim().min(1).max(64);

export function createServer(defaultHolderNumber: string | null = null): McpServer {
  const server = new McpServer({
    name: "premium-bonds-mcp",
    version: serverVersion,
  });
  server.registerTool(
    "check_prizes",
    {
      description:
        "Check NS&I Premium Bonds winnings for the supplied holder. Amounts are in pence. The all period combines this month and the last six months. Check for partial failures before reporting a total. Use unclaimed separately.",
      inputSchema: {
        holderNumber: holderNumberSchema
          .optional()
          .describe("Your NS&I holder’s number as text. Omit it to use the connection default."),
        period: z.enum(["this_month", "last_six_months", "unclaimed", "all"]).default("this_month"),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ holderNumber, period }) => {
      const selectedHolderNumber = holderNumber ?? defaultHolderNumber;
      const parsedHolderNumber = holderNumberSchema.safeParse(selectedHolderNumber);
      if (!parsedHolderNumber.success) {
        logPrizeLookup(period, "invalid_input");
        const message =
          selectedHolderNumber === null
            ? "Supply your NS&I holder’s number as holderNumber or configure the Premium-Bonds-Holder-Number header."
            : "The configured NS&I holder’s number must be non-empty text of at most 64 characters.";
        return { isError: true, content: [{ type: "text", text: message }] };
      }

      const client = new PremiumBondsClient({
        holderNumber: parsedHolderNumber.data,
        fetch: (url, options) => {
          const headers = new Headers(options?.headers);
          headers.set(
            "User-Agent",
            `premium-bonds-mcp/${serverVersion} (+https://premium-bonds-mcp.hdgsn.dev/)`,
          );
          return fetch(url, { ...options, headers });
        },
      });
      try {
        const lookups = {
          this_month: () => client.getThisMonthsDraw(),
          last_six_months: () => client.getLastSixMonths(),
          unclaimed: () => client.getUnclaimedPrizes(),
          all: () => client.getPrizes(),
        };
        const result = await lookups[period]();
        const partial =
          "checks" in result &&
          Object.values(result.checks).some((check) => check.status === "ERROR");
        logPrizeLookup(period, partial ? "partial" : "ok");
        return {
          structuredContent: { ...result },
          content: [{ type: "text", text: JSON.stringify(result) }],
        };
      } catch (error) {
        const reason = error instanceof PremiumBondsError ? error.code : "lookup_failed";
        logPrizeLookup(period, "error", reason);
        return {
          isError: true,
          content: [{ type: "text", text: `NS&I prize lookup failed (${reason}).` }],
        };
      }
    },
  );

  return server;
}
