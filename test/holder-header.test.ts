import assert from "node:assert/strict";
import test from "node:test";
import worker from "../src/index.ts";

async function checkThisMonth(holderNumber?: string, configuredHolderNumber?: string) {
  const headers = new Headers({
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
  });
  if (configuredHolderNumber !== undefined) {
    headers.set("Premium-Bonds-Holder-Number", configuredHolderNumber);
  }

  const response = await worker.fetch(
    new Request("https://premium-bonds-mcp.hdgsn.dev/mcp", {
      method: "POST",
      headers,
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "check_this_month", arguments: { holderNumber } },
      }),
    }),
  );
  const { result } = await response.json();
  return result;
}

test("uses the connection default for each request and permits an explicit override", async (t) => {
  const requestedHolders: string[] = [];
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    const body = new URLSearchParams(init.body);
    const holderNumber = body.get("field_premium_bond_number");
    assert.equal(body.get("field_premium_bond_period"), "this_month");
    requestedHolders.push(holderNumber);
    return Response.json({
      status: "no_win",
      holder_number: holderNumber,
      header: "",
      tagline: "",
      history: [],
    });
  });

  const results = await Promise.all([
    checkThisMonth(undefined, "00123"),
    checkThisMonth(undefined, "00456"),
    checkThisMonth("00789", "00123"),
  ]);

  assert.deepEqual(requestedHolders.sort(), ["00123", "00456", "00789"]);
  for (const result of results) {
    assert.equal(result.structuredContent.status, "no_wins_found");
    assert.equal(result.structuredContent.holders[0].status, "no_win");
  }
  assert.deepEqual(
    results.map((result) => result.structuredContent.holders[0].holderNumber),
    ["…0123", "…0456", "00789"],
  );
  assert.doesNotMatch(JSON.stringify(results.slice(0, 2)), /00123|00456/);
});

test("reports missing and invalid holder numbers without querying NS&I", async (t) => {
  const upstream = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("Unexpected NS&I lookup");
  });

  const missing = await checkThisMonth();
  assert.equal(missing.isError, true);
  assert.match(missing.content[0].text, /Supply your NS&I holder/);

  const invalid = await checkThisMonth(undefined, "a".repeat(65));
  assert.equal(invalid.isError, true);
  assert.match(invalid.content[0].text, /at most 64 characters/);
  assert.equal(upstream.mock.callCount(), 0);
});
