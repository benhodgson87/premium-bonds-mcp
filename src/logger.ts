import { AsyncLocalStorage } from "node:async_hooks";
import type { ErrorCode } from "premium-bonds-client";
import winston from "winston";
import type { McpRequestDetails } from "./request-details.js";
import type { PrizeToolName } from "./server.js";

export const requestContext = new AsyncLocalStorage<{ reqId: string }>();

const formatter = winston.format.combine(winston.format.timestamp(), winston.format.json());
const formattedMessage = Symbol.for("message");

type LogLevel = "info" | "warn" | "error";
type LogEvent = "premium_bonds.mcp.request.completed" | "premium_bonds.prize_lookup.completed";
type LookupOutcome = "ok" | "partial" | "error" | "invalid_input";

function writeLog(
  level: LogLevel,
  event: LogEvent,
  message: string,
  metadata: Record<string, string | number | undefined>,
): void {
  const log = formatter.transform(
    { level, event, message, reqId: requestContext.getStore()?.reqId, ...metadata },
    formatter.options,
  );

  // Use the Workers console directly to avoid Winston's Node stream diagnostics.
  if (typeof log === "object") {
    console[level === "info" ? "log" : level](log[formattedMessage]);
  }
}

export function logMcpRequest(
  { method, tool }: McpRequestDetails,
  status: number,
  durationMs: number,
): void {
  const level = status >= 500 ? "error" : "info";
  const operation = tool ? `${method} (${tool})` : method;
  writeLog(level, "premium_bonds.mcp.request.completed", `[MCP] Request completed: ${operation}`, {
    method,
    tool,
    status,
    durationMs,
  });
}

export function logPrizeLookup(
  tool: PrizeToolName,
  outcome: LookupOutcome,
  batch: {
    reason?: ErrorCode | "lookup_failed";
    holderCount: number;
    successfulCheckCount: number;
    failedCheckCount: number;
    durationMs: number;
  },
): void {
  const level = outcome === "ok" ? "info" : "warn";
  writeLog(level, "premium_bonds.prize_lookup.completed", `[MCP] Tool completed (${tool})`, {
    tool,
    outcome,
    ...batch,
  });
}
