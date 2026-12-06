import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { PremiumBondsClient, PremiumBondsError } from "premium-bonds-client";
import { z } from "zod";
import { logPrizeLookup } from "./logger.js";

const serverVersion = "0.3.1"; // x-release-please-version

const holderNumberSchema = z.string().trim().min(1).max(64);

const prizeTools = [
  {
    name: "check_this_month",
    title: "This month’s draw",
    description: "Get NS&I Premium Bonds prizes for this month’s draw.",
    lookup: (client: PremiumBondsClient) => client.getThisMonthsDraw(),
  },
  {
    name: "check_last_six_months",
    title: "Six-month prize history",
    description: "Get NS&I Premium Bonds prizes from the last six months.",
    lookup: (client: PremiumBondsClient) => client.getLastSixMonths(),
  },
  {
    name: "check_unclaimed_prizes",
    title: "Unclaimed prizes",
    description: "Check prizes NS&I lists as unclaimed for the holder.",
    lookup: async (client: PremiumBondsClient) => {
      const result = await client.getUnclaimedPrizes();
      return {
        ...result,
        prizes: result.prizes.map(({ bondNumber, amountPence, drawMonth }) => ({
          bondNumber,
          amountPence,
          drawMonth,
        })),
      };
    },
  },
  {
    name: "check_recent_prizes",
    title: "Combined recent prizes",
    description:
      "Combine this month’s draw and the last six months of prizes, counting each matching prize once. Check for partial failures before using the total.",
    lookup: (client: PremiumBondsClient) => client.getPrizes(),
  },
] as const;

export type PrizeToolName = (typeof prizeTools)[number]["name"];

export function isPrizeToolName(name: unknown): name is PrizeToolName {
  return prizeTools.some((tool) => tool.name === name);
}

export function createServer(defaultHolderNumber: string | null = null): McpServer {
  const server = new McpServer({
    name: "premium-bonds-mcp",
    version: serverVersion,
  });
  for (const tool of prizeTools) {
    registerPrizeTool(server, tool, defaultHolderNumber);
  }

  return server;
}

function registerPrizeTool(
  server: McpServer,
  tool: (typeof prizeTools)[number],
  defaultHolderNumber: string | null,
): void {
  server.registerTool(
    tool.name,
    {
      title: tool.title,
      description: tool.description,
      inputSchema: {
        holderNumber: holderNumberSchema
          .optional()
          .describe(
            "Your NS&I holder’s number as text. If omitted, the server uses the `Premium-Bonds-Holder-Number` request header.",
          ),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ holderNumber }) => {
      const selectedHolderNumber = holderNumber ?? defaultHolderNumber;
      const parsedHolderNumber = holderNumberSchema.safeParse(selectedHolderNumber);
      if (!parsedHolderNumber.success) {
        logPrizeLookup(tool.name, "invalid_input");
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
        const result = await tool.lookup(client);
        const partial =
          "checks" in result &&
          Object.values(result.checks).some((check) => check.status === "ERROR");
        logPrizeLookup(tool.name, partial ? "partial" : "ok");
        return {
          structuredContent: { ...result },
          content: [{ type: "text", text: JSON.stringify(result) }],
        };
      } catch (error) {
        const reason = error instanceof PremiumBondsError ? error.code : "lookup_failed";
        logPrizeLookup(tool.name, "error", reason);
        return {
          isError: true,
          content: [{ type: "text", text: `NS&I prize lookup failed (${reason}).` }],
        };
      }
    },
  );
}
