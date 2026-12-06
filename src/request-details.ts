import type { JSONRPCMessage } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { isPrizeToolName, type PrizeToolName } from "./server.js";

const knownMethods = z.enum([
  "initialize",
  "notifications/initialized",
  "notifications/cancelled",
  "ping",
  "tools/list",
  "tools/call",
  "resources/list",
  "resources/templates/list",
  "resources/read",
  "prompts/list",
  "prompts/get",
  "logging/setLevel",
  "completion/complete",
]);

export interface McpRequestDetails {
  method: z.infer<typeof knownMethods> | "unknown" | "unclassified" | "batch";
  tool?: PrizeToolName;
}

export function describeMcpMessage(message: JSONRPCMessage): McpRequestDetails {
  if (!("method" in message)) {
    return { method: "unclassified" };
  }

  const method = knownMethods.safeParse(message.method);
  if (!method.success) {
    return { method: "unknown" };
  }

  if (method.data === "tools/call" && isPrizeToolName(message.params?.name)) {
    return { method: method.data, tool: message.params.name };
  }

  return { method: method.data };
}
