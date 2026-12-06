import assert from "node:assert/strict";
import test from "node:test";
import worker from "../src/index.ts";

async function checkPrizes(name: "check_recent_prizes" | "check_unclaimed_prizes") {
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
          name,
          arguments: { holderNumber: "00123" },
        },
      }),
    }),
  );
  const { result } = await response.json();
  assert.deepEqual(JSON.parse(result.content[0].text), result.structuredContent);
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

  const combined = await checkPrizes("check_recent_prizes");
  assert.deepEqual(requestedPeriods, ["this_month", "last_six_month"]);
  assert.deepEqual(Object.keys(combined.checks).sort(), ["lastSixMonths", "thisMonth"]);
  assert.equal(combined.totalPence, 2500);

  const unclaimed = await checkPrizes("check_unclaimed_prizes");
  assert.equal(requestedPeriods.at(-1), "unclaimed_prize");
  assert.equal(unclaimed.totalPence, 5000);
  assert.deepEqual(unclaimed.prizes, [
    { bondNumber: "OLDER-PRIZE", amountPence: 5000, drawMonth: "2024-01" },
  ]);
});
