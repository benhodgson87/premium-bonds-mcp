import worker from "./index.js";

async function checkThisMonth(holderNumbers) {
  const request = new Request("https://premium-bonds-mcp.example/mcp", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "check_this_month", arguments: { holderNumbers } },
    }),
  });
  const response = await worker.fetch(request);
  const { result, error } = await response.json();
  if (!response.ok || error || !result) {
    throw new Error("The MCP request did not return a tool result");
  }
  return result;
}

export default {
  async test() {
    const normal = await checkThisMonth(["synthetic", "synthetic-other"]);
    if (
      normal.isError ||
      normal.structuredContent?.lookupStatus !== "complete" ||
      normal.structuredContent.status !== "no_wins_found" ||
      normal.structuredContent.holders.map((holder) => holder.holderNumber).join(",") !==
        "synthetic,synthetic-other"
    ) {
      throw new Error("The MCP could not complete a normal lookup in Workers");
    }

    const redirect = await checkThisMonth(["synthetic-redirect"]);
    if (
      !redirect.isError ||
      redirect.structuredContent?.lookupStatus !== "failed" ||
      redirect.structuredContent.holders[0]?.error?.code !== "redirect"
    ) {
      throw new Error("The MCP did not report the upstream redirect");
    }

    const response = await fetch("https://fixture.invalid/redirect-count");
    if ((await response.json()) !== 0) {
      throw new Error("The Worker sent a request to the upstream redirect target");
    }
  },
};
