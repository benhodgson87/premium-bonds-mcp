import { AsyncLocalStorage } from "node:async_hooks";
import process from "node:process";
import type { ErrorCode } from "premium-bonds-client";
import winston from "winston";
import type { PrizeToolName } from "./server.js";

export const requestContext = new AsyncLocalStorage<{ reqId: string }>();

const requestId = winston.format((info) => {
  const context = requestContext.getStore();
  if (context) {
    info.reqId = context.reqId;
  }
  return info;
});

const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    requestId(),
    winston.format.timestamp(),
    process.env.NODE_ENV === "development"
      ? winston.format.combine(winston.format.colorize(), winston.format.simple())
      : winston.format.json(),
  ),
  transports: [new winston.transports.Console({ forceConsole: true })],
});

type LookupOutcome = "ok" | "partial" | "error" | "invalid_input";

export function logMcpRequest(status: number, durationMs: number): void {
  const level = status >= 500 ? "error" : "info";
  logger.log(level, "MCP request completed", { status, durationMs });
}

export function logPrizeLookup(
  tool: PrizeToolName,
  outcome: LookupOutcome,
  reason?: ErrorCode | "lookup_failed",
): void {
  const level = outcome === "ok" ? "info" : "warn";
  logger.log(level, "Prize lookup completed", { tool, outcome, reason });
}
