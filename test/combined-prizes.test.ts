import assert from "node:assert/strict";
import test from "node:test";
import worker from "../src/index.ts";

async function checkPrizes(period: "all" | "unclaimed") {
  const response = await worker.fetch(
    new Request("https://premium-bonds-mcp.hdgsn.dev/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
          name: "check_prizes",
          arguments: { holderNumber: "00123", period },
        },
      }),
    }),
  );
  const { result } = await response.json();
  return result.structuredContent;
}

test("keeps unclaimed prizes separate from the combined lookup", async (t) => {
  const requestedPeriods: string[] = [];
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    const body = new URLSearchParams(init.body);
    const period = body.get("field_premium_bond_period");
    requestedPeriods.push(period);
    const prize =
      period === "unclaimed_prize"
        ? { bond_number: "OLDER-PRIZE", prize: "£50", date: "2024-01-01" }
        : { bond_number: "RECENT-PRIZE", prize: "£25", date: "2026-11-01" };
    return Response.json({
      status: "win",
      holder_number: body.get("field_premium_bond_number"),
      header: "",
      tagline: "",
      history: [prize],
    });
  });

  const combined = await checkPrizes("all");
  assert.deepEqual(requestedPeriods, ["this_month", "last_six_month"]);
  assert.deepEqual(Object.keys(combined.checks).sort(), ["lastSixMonths", "thisMonth"]);
  assert.equal(combined.totalPence, 2500);

  const unclaimed = await checkPrizes("unclaimed");
  assert.equal(requestedPeriods.at(-1), "unclaimed_prize");
  assert.equal(unclaimed.totalPence, 5000);
  assert.equal(unclaimed.prizes[0].isListedAsUnclaimed, true);
});
