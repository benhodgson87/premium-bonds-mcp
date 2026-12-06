import assert from "node:assert/strict";
import test from "node:test";
import worker from "../src/index.ts";

function sendRpcRequest(method: string, params: object = {}, headers: Record<string, string> = {}) {
  return worker.fetch(
    new Request("https://premium-bonds-mcp.hdgsn.dev/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        ...headers,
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
    assert.deepEqual(Object.keys(tool.inputSchema.properties), ["holderNumbers"]);
    assert.deepEqual(tool.inputSchema.required, ["holderNumbers"]);
  }
});

test("requires holderNumbers even when the former connection header is present", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async (_url, init) => {
    const form = new URLSearchParams(init.body);
    assert.equal(form.get("field_premium_bond_period"), "this_month");
    assert.equal(form.get("field_premium_bond_number"), "00123");
    return Response.json({
      status: "no_win",
      holder_number: "00123",
      header: "",
      tagline: "",
      history: [],
    });
  });
  const headers = { "Premium-Bonds-Holder-Number": "00456" };

  const headerOnly = await sendRpcRequest(
    "tools/call",
    {
      name: "check_this_month",
      arguments: {},
    },
    headers,
  );
  const { result: rejected } = await headerOnly.json();
  assert.equal(rejected.isError, true);
  assert.match(rejected.content[0].text, /holderNumbers/);
  assert.equal(fetch.mock.callCount(), 0);

  const withArray = await sendRpcRequest(
    "tools/call",
    {
      name: "check_this_month",
      arguments: { holderNumbers: ["00123"] },
    },
    headers,
  );
  const { result } = await withArray.json();
  assert.equal(result.isError, false);
  assert.equal(result.structuredContent.status, "no_wins_found");
  assert.equal(result.structuredContent.holders[0].status, "no_win");
  assert.equal(result.structuredContent.holders[0].holderNumber, "00123");
  assert.equal(fetch.mock.callCount(), 1);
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
