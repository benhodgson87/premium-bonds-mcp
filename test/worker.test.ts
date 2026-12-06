import assert from "node:assert/strict";
import test from "node:test";
import worker from "../src/index.ts";

function sendRpcRequest(method: string, params: object = {}) {
  return worker.fetch(
    new Request("https://premium-bonds-mcp.hdgsn.dev/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    }),
  );
}

test("agents can initialise and discover the read-only tool without credentials", async () => {
  const response = await sendRpcRequest("initialize", {
    protocolVersion: "2025-03-26",
    capabilities: {},
    clientInfo: { name: "test", version: "1" },
  });
  assert.equal((await response.json()).result.serverInfo.name, "premium-bonds-mcp");
  const listResponse = await sendRpcRequest("tools/list");
  const {
    result: { tools },
  } = await listResponse.json();
  assert.deepEqual(
    tools.map((tool) => tool.name),
    ["check_this_month", "check_last_six_months", "check_unclaimed_prizes", "check_recent_prizes"],
  );
  for (const tool of tools) {
    assert.equal(tool.annotations.readOnlyHint, true);
    assert.deepEqual(Object.keys(tool.inputSchema.properties), ["holderNumber", "holderNumbers"]);
    assert.match(
      tool.inputSchema.properties.holderNumber.description,
      /Premium-Bonds-Holder-Number/,
    );
  }
});

test("concurrent lookups retain each caller's holder and return normalised winnings", async (t) => {
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    const body = new URLSearchParams(init.body);
    const holderNumber = body.get("field_premium_bond_number");
    assert.equal(body.get("field_premium_bond_period"), "last_six_month");
    return Response.json({
      status: "win",
      holder_number: holderNumber,
      header: "",
      tagline: "",
      history: [{ bond_number: `B-${holderNumber}`, prize: "£25", date: "2026-11-01" }],
    });
  });
  await Promise.all(
    ["00123", "00456"].map(async (holderNumber) => {
      const response = await sendRpcRequest("tools/call", {
        name: "check_last_six_months",
        arguments: { holderNumber },
      });
      assert.equal(response.headers.get("cache-control"), "no-store");
      const result = (await response.json()).result.structuredContent;
      assert.equal(result.totalPence, 2500);
      assert.equal(result.holders[0].status, "win");
      assert.equal(result.holders[0].prizes[0].bondNumber, "B-" + holderNumber);
    }),
  );
});
