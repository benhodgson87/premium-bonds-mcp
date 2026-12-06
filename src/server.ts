import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { PremiumBondsClient } from "premium-bonds-client";
import { z } from "zod";
import { draws, getMostRecentDraw, getNextDraw } from "./draw-dates.js";
import { logPrizeLookup } from "./logger.js";
import { checkHolder, formatLookupResult, type HolderResult } from "./lookup-result.js";

const serverVersion = "0.5.0"; // x-release-please-version

const maxHolders = 5;
const maxConcurrentHolders = 2;
const upstreamIntervalMs = 250;
const prizeToolInput = z
  .object({
    holderNumbers: z
      .array(z.string().trim().min(1).max(64))
      .min(1)
      .describe(
        "One or more NS&I holder numbers as text, with up to five distinct numbers. Use a one-item array for a single holder.",
      ),
  })
  .strict();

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

const drawTools = [
  {
    name: "get_draw_dates",
    title: "Premium Bonds draw dates",
    description:
      "Get all published Premium Bonds draw dates held in the calendar. No holder number is needed.",
    lookup: () => ({ draws }),
  },
  {
    name: "get_next_draw_date",
    title: "Next Premium Bonds draw",
    description:
      "Get the first scheduled draw after today in London, or null if the calendar has no later draw.",
    lookup: () => ({ draw: getNextDraw() }),
  },
  {
    name: "get_most_recent_draw_date",
    title: "Most recent Premium Bonds draw",
    description:
      "Get the latest scheduled draw on or before today in London, or null if the calendar has no such draw.",
    lookup: () => ({ draw: getMostRecentDraw() }),
  },
] as const;

export type ToolName = PrizeToolName | (typeof drawTools)[number]["name"];

export function isToolName(name: unknown): name is ToolName {
  return (
    prizeTools.some((tool) => tool.name === name) || drawTools.some((tool) => tool.name === name)
  );
}

export function createServer(): McpServer {
  const server = new McpServer({
    name: "premium-bonds-mcp",
    version: serverVersion,
  });
  for (const tool of prizeTools) {
    registerPrizeTool(server, tool);
  }

  for (const { name, title, description, lookup } of drawTools) {
    server.registerTool(
      name,
      {
        title,
        description,
        annotations: {
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false,
        },
      },
      () => {
        const structuredContent = lookup();
        return {
          content: [{ type: "text", text: JSON.stringify(structuredContent) }],
          structuredContent,
        };
      },
    );
  }

  return server;
}

function registerPrizeTool(server: McpServer, tool: (typeof prizeTools)[number]): void {
  server.registerTool(
    tool.name,
    {
      title: tool.title,
      description: tool.description,
      inputSchema: prizeToolInput,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ holderNumbers }) => {
      const startedAt = Date.now();
      const selectedHolders = [...new Set(holderNumbers)];
      if (selectedHolders.length > maxHolders) {
        logPrizeLookup(tool.name, "invalid_input", {
          holderCount: selectedHolders.length,
          successfulCheckCount: 0,
          failedCheckCount: 0,
          durationMs: Date.now() - startedAt,
        });
        return invalidInput("Supply up to five distinct NS&I holder numbers in holderNumbers.");
      }

      const holders = await lookupHolders(tool, selectedHolders);
      const { response, reason, successfulCheckCount, failedCheckCount } = formatLookupResult(
        holders,
        tool.name,
        tool.subject,
      );
      const { lookupStatus } = response.structuredContent;
      const outcomes = {
        complete: "ok",
        partial: "partial",
        failed: "error",
      } as const;
      logPrizeLookup(tool.name, outcomes[lookupStatus], {
        reason,
        holderCount: holders.length,
        successfulCheckCount,
        failedCheckCount,
        durationMs: Date.now() - startedAt,
      });
      return response;
    },
  );
}

async function lookupHolders(
  tool: (typeof prizeTools)[number],
  holderNumbers: string[],
): Promise<HolderResult[]> {
  const pacedFetch = createPacedFetch();
  const pending = holderNumbers.entries();
  const holders: HolderResult[] = [];
  async function lookupNext() {
    for (const [index, holderNumber] of pending) {
      const client = new PremiumBondsClient({
        holderNumber,
        // Share the start-to-start interval across all clients in this tool call.
        minIntervalMs: 0,
        fetch: pacedFetch,
      });
      holders[index] = await checkHolder(
        holderNumber,
        () => tool.lookup(client),
        tool.name === "check_recent_prizes",
      );
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(maxConcurrentHolders, holderNumbers.length) }, lookupNext),
  );
  return holders;
}

function createPacedFetch(): typeof fetch {
  let previousStart = Promise.resolve();
  let lastStartedAt = -Infinity;
  return async (url, options) => {
    const headers = new Headers(options?.headers);
    headers.set(
      "User-Agent",
      `premium-bonds-mcp/${serverVersion} (+https://premium-bonds-mcp.hdgsn.dev/)`,
    );
    const start = previousStart.then(async () => {
      const earliestStartAt = lastStartedAt + upstreamIntervalMs;
      while (Date.now() < earliestStartAt) {
        await new Promise((resolve) => setTimeout(resolve, earliestStartAt - Date.now()));
      }
      lastStartedAt = Date.now();
    });
    previousStart = start;
    await start;
    options?.signal?.throwIfAborted();
    return fetch(url, { ...options, headers });
  };
}

function invalidInput(message: string) {
  return { isError: true, content: [{ type: "text" as const, text: message }] };
}
