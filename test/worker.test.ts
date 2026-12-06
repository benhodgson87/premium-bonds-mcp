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

test("agents can initialise and discover the read-only tools without credentials", async () => {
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
    [
      "check_this_month",
      "check_last_six_months",
      "check_unclaimed_prizes",
      "check_recent_prizes",
      "get_draw_dates",
    ],
  );
  for (const tool of tools) {
    assert.equal(tool.annotations.readOnlyHint, true);
    if (tool.name === "get_draw_dates") {
      assert.deepEqual(tool.inputSchema.required ?? [], []);
    } else {
      assert.deepEqual(Object.keys(tool.inputSchema.properties), ["holderNumbers"]);
      assert.deepEqual(tool.inputSchema.required, ["holderNumbers"]);
    }
  }
});

test("returns the draw calendar without a holder number or an upstream request", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("Unexpected upstream request");
  });
  const response = await sendRpcRequest("tools/call", { name: "get_draw_dates" });
  const { result } = await response.json();

  assert.equal(response.status, 200);
  assert.deepEqual(JSON.parse(result.content[0].text), result.structuredContent);
  const { draws } = result.structuredContent;
  assert.equal(draws.length, 12);
  assert.deepEqual(draws[0], { drawMonth: "2027-01", drawDate: "2027-01-04" });
  assert.deepEqual(draws[4], { drawMonth: "2027-05", drawDate: "2027-05-04" });
  assert.deepEqual(draws[11], { drawMonth: "2027-12", drawDate: "2027-12-01" });
  assert.equal(fetch.mock.callCount(), 0);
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
        arguments: { holderNumbers: [holderNumber] },
      });
      assert.equal(response.headers.get("cache-control"), "no-store");
      const result = (await response.json()).result.structuredContent;
      assert.equal(result.totalPence, 2500);
      assert.equal(result.holders[0].status, "win");
      assert.equal(result.holders[0].prizes[0].bondNumber, "B-" + holderNumber);
    }),
  );
});
