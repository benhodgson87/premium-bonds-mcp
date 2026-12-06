import assert from "node:assert/strict";
import test from "node:test";
import worker from "../src/index.ts";

async function checkThisMonth(holderNumbers?: string[]) {
  const headers = new Headers({
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    "Premium-Bonds-Holder-Number": "00456",
  });

  const response = await worker.fetch(
    new Request("https://premium-bonds-mcp.hdgsn.dev/mcp", {
      method: "POST",
      headers,
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "check_this_month", arguments: { holderNumbers } },
      }),
    }),
  );
  const { result } = await response.json();
  return result;
}

test("ignores the former holder header and uses the one-item holderNumbers array", async (t) => {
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

  const result = await checkThisMonth(["00123"]);
  assert.deepEqual(requestedHolders, ["00123"]);
  assert.equal(result.structuredContent.status, "no_wins_found");
  assert.equal(result.structuredContent.holders[0].status, "no_win");
  assert.equal(result.structuredContent.holders[0].holderNumber, "00123");
  assert.doesNotMatch(JSON.stringify(result), /00456/);
});

test("rejects a header-only request without querying NS&I", async (t) => {
  const upstream = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("Unexpected NS&I lookup");
  });

  const missing = await checkThisMonth();
  assert.equal(missing.isError, true);
  assert.match(missing.content[0].text, /holderNumbers/);
  assert.equal(upstream.mock.callCount(), 0);
});
