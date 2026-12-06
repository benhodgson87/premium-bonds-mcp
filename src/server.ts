import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { PremiumBondsClient } from "premium-bonds-client";
import { z } from "zod";
import { logPrizeLookup } from "./logger.js";
import {
  checkHolder,
  formatLookupResult,
  holderSuffix,
  type HolderResult,
} from "./lookup-result.js";

const serverVersion = "0.3.1"; // x-release-please-version

const holderNumberSchema = z.string().trim().min(1).max(64);
const maxHolders = 10;

const prizeTools = [
  {
    name: "check_this_month",
    title: "This month’s draw",
    subject: "this month’s draw",
    description: "Get NS&I Premium Bonds prizes for this month’s draw.",
    lookup: (client: PremiumBondsClient) => client.getThisMonthsDraw(),
  },
  {
    name: "check_last_six_months",
    title: "Six-month prize history",
    subject: "the six-month prize history",
    description: "Get NS&I Premium Bonds prizes from the last six months.",
    lookup: (client: PremiumBondsClient) => client.getLastSixMonths(),
  },
  {
    name: "check_unclaimed_prizes",
    title: "Unclaimed prizes",
    subject: "unclaimed prizes",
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
    subject: "recent prizes",
    description:
      "Combine this month’s draw and the last six months of prizes, counting each matching prize once. Read lookupStatus before reporting the total.",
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
        holderNumbers: z
          .array(holderNumberSchema)
          .min(1)
          .max(maxHolders)
          .optional()
          .describe("NS&I holder numbers as text. Supply either holderNumbers or holderNumber."),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ holderNumber, holderNumbers }) => {
      if (holderNumber !== undefined && holderNumbers !== undefined) {
        logPrizeLookup(tool.name, "invalid_input");
        return invalidInput("Supply either holderNumber or holderNumbers.");
      }

      const selectedHolderNumber = holderNumber ?? defaultHolderNumber;
      const parsedHolderNumber = holderNumberSchema.safeParse(selectedHolderNumber);
      const selectedHolders =
        holderNumbers ?? (parsedHolderNumber.success ? [parsedHolderNumber.data] : null);
      if (selectedHolders === null) {
        logPrizeLookup(tool.name, "invalid_input");
        const message =
          selectedHolderNumber === null
            ? "Supply your NS&I holder’s number as holderNumber or configure the Premium-Bonds-Holder-Number header."
            : "The configured NS&I holder’s number must be non-empty text of at most 64 characters.";
        return invalidInput(message);
      }

      const fromHeader = holderNumber === undefined && holderNumbers === undefined;
      const holders: HolderResult[] = [];
      for (const number of new Set(selectedHolders)) {
        const holder = fromHeader ? `…${holderSuffix(number)}` : number;
        const client = new PremiumBondsClient({
          holderNumber: number,
          fetch: (url, options) => {
            const headers = new Headers(options?.headers);
            headers.set(
              "User-Agent",
              `premium-bonds-mcp/${serverVersion} (+https://premium-bonds-mcp.hdgsn.dev/)`,
            );
            return fetch(url, { ...options, headers });
          },
        });
        holders.push(
          await checkHolder(holder, () => tool.lookup(client), tool.name === "check_recent_prizes"),
        );
      }

      const { response, reason } = formatLookupResult(holders, tool.subject);
      const { lookupStatus } = response.structuredContent;
      const outcomes = {
        complete: "ok",
        partial: "partial",
        failed: "error",
      } as const;
      logPrizeLookup(tool.name, outcomes[lookupStatus], reason);
      return response;
    },
  );
}

function invalidInput(message: string) {
  return { isError: true, content: [{ type: "text" as const, text: message }] };
}
