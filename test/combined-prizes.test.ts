import assert from "node:assert/strict";
import test from "node:test";
import { PremiumBondsError } from "premium-bonds-client";
import worker from "../src/index.ts";

async function callTool(name: string, args: object = { holderNumbers: ["00123"] }) {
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
          arguments: args,
        },
      }),
    }),
  );
  const { result } = await response.json();
  return result;
}

function lookupData(result, currentDraw = false) {
  assert.deepEqual(JSON.parse(result.content.at(-1).text), result.structuredContent);
  assert.deepEqual(Object.keys(result.structuredContent).sort(), [
    ...(currentDraw ? ["drawDate", "drawMonth"] : []),
    "holders",
    "lookupStatus",
    "status",
    "totalPence",
  ]);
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
        : { bond_number: "RECENT-PRIZE", prize: "£25", date: "2027-01-04" };
    return Response.json({
      status: "win",
      holder_number: body.get("field_premium_bond_number"),
      header: "",
      tagline: "",
      history: [prize],
    });
  });

  const combined = lookupData(await callTool("check_recent_prizes"));
  assert.deepEqual(requestedPeriods, ["this_month", "last_six_month"]);
  assert.deepEqual(Object.keys(combined.holders[0].checks).sort(), ["lastSixMonths", "thisMonth"]);
  assert.equal(combined.totalPence, 2500);
  assert.equal(combined.holders[0].status, "win");
  assert.equal(combined.holders[0].prizes[0].drawDate, "2027-01-04");

  const unclaimed = lookupData(await callTool("check_unclaimed_prizes"));
  assert.equal(requestedPeriods.at(-1), "unclaimed_prize");
  assert.equal(unclaimed.totalPence, 5000);
  assert.equal(unclaimed.holders[0].status, "win");
  assert.deepEqual(unclaimed.holders[0].prizes, [
    { bondNumber: "OLDER-PRIZE", amountPence: 5000, drawMonth: "2024-01", drawDate: null },
  ]);
});

test("totals prizes for distinct holders and preserves leading zeroes", async (t) => {
  const requestedHolders: string[] = [];
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    const holderNumber = new URLSearchParams(init.body).get("field_premium_bond_number");
    requestedHolders.push(holderNumber);
    return prizeResponse(holderNumber, holderNumber === "00123" ? "£100" : "£25", "2027-01-04");
  });

  const result = await callTool("check_this_month", {
    holderNumbers: ["00123", "00456", " 00123 ", "00456", "00123", "00123"],
  });
  const data = lookupData(result, true);
  assert.equal(result.isError, false);
  assert.equal(result.content.length, 1);
  assert.equal(data.lookupStatus, "complete");
  assert.equal(data.status, "wins_found");
  assert.equal(data.totalPence, 12500);
  assert.equal(data.drawMonth, "2027-01");
  assert.equal(data.drawDate, "2027-01-04");
  assert.ok(data.holders.every((holder) => !("drawMonth" in holder)));
  assert.deepEqual(requestedHolders, ["00123", "00456"]);
  assert.deepEqual(
    data.holders.map(({ holderNumber, lookupStatus, totalPence }) => [
      holderNumber,
      lookupStatus,
      totalPence,
    ]),
    [
      ["00123", "complete", 10000],
      ["00456", "complete", 2500],
    ],
  );
});

test("zero confirmed winnings with a failed holder is a partial result", async (t) => {
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    const holderNumber = new URLSearchParams(init.body).get("field_premium_bond_number");
    if (holderNumber === "00456") {
      throw new PremiumBondsError("timeout", "Private detail 00456");
    }
    return prizeResponse(holderNumber);
  });

  const result = await callTool("check_last_six_months", { holderNumbers: ["00123", "00456"] });
  const data = lookupData(result);
  assert.equal(result.isError, false);
  assert.equal(data.lookupStatus, "partial");
  assert.equal(data.status, "no_wins_found");
  assert.equal(data.totalPence, 0);
  assert.equal(data.holders[0].lookupStatus, "complete");
  assert.deepEqual(data.holders[1], {
    holderNumber: "00456",
    lookupStatus: "failed",
    status: "unknown",
    totalPence: null,
    error: { code: "timeout" },
  });
  assert.match(result.content[0].text, /No wins were confirmed in the checks that completed/);
  assert.match(result.content[0].text, /holder 2 ending in 0456 because NS&I timed out/);
  assert.doesNotMatch(JSON.stringify(result), /Private detail/);
  assert.doesNotMatch(result.content[0].text, /00456/);
});

test("combined lookups retain confirmed prizes when this month's draw fails", async (t) => {
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    const body = new URLSearchParams(init.body);
    if (body.get("field_premium_bond_period") === "this_month") {
      throw new PremiumBondsError("timeout", "Private detail");
    }
    return prizeResponse(body.get("field_premium_bond_number"), "£75");
  });

  const result = await callTool("check_recent_prizes");
  const data = lookupData(result);
  assert.equal(result.isError, false);
  assert.equal(data.lookupStatus, "partial");
  assert.equal(data.status, "wins_found");
  assert.equal(data.totalPence, 7500);
  assert.equal(data.holders[0].lookupStatus, "partial");
  assert.equal(data.holders[0].status, "win");
  assert.equal(data.holders[0].prizes[0].amountPence, 7500);
  assert.deepEqual(data.holders[0].errors, { thisMonth: { code: "timeout" } });
  assert.match(result.content[0].text, /£75 confirmed so far/);
  assert.match(result.content[0].text, /this month’s draw for holder ending in 0123/);
});

test("failed combined lookups report both upstream errors and a null total", async (t) => {
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    const period = new URLSearchParams(init.body).get("field_premium_bond_period");
    if (period === "this_month") {
      throw new PremiumBondsError("timeout", "Private detail");
    }
    return new Response(null, { status: 503 });
  });

  const result = await callTool("check_recent_prizes");
  const data = lookupData(result);
  assert.equal(result.isError, true);
  assert.equal(data.lookupStatus, "failed");
  assert.equal(data.status, "unknown");
  assert.equal(data.totalPence, null);
  assert.deepEqual(data.holders[0], {
    holderNumber: "00123",
    lookupStatus: "failed",
    status: "unknown",
    totalPence: null,
    errors: { thisMonth: { code: "timeout" }, lastSixMonths: { code: "http", httpStatus: 503 } },
  });
  assert.match(result.content[0].text, /No winnings total could be confirmed/);
  assert.match(result.content[0].text, /this month’s draw.*the six-month prize history/);
});

test("invalid batch input fails before any lookup", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("Unexpected upstream lookup");
  });

  for (const args of [
    {},
    { holderNumbers: [] },
    { holderNumbers: [123] },
    { holderNumbers: ["00123", " "] },
    { holderNumbers: ["1", "2", "3", "4", "5", "6", "1"] },
  ]) {
    assert.equal((await callTool("check_this_month", args)).isError, true);
  }
  assert.equal(fetch.mock.callCount(), 0);
});

test("a partial holder with no confirmed prizes has an unknown win status", async (t) => {
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    const body = new URLSearchParams(init.body);
    if (body.get("field_premium_bond_period") === "this_month") {
      throw new PremiumBondsError("timeout", "Private detail");
    }
    return prizeResponse(body.get("field_premium_bond_number"));
  });
  const data = lookupData(await callTool("check_recent_prizes"));
  assert.equal(data.totalPence, 0);
  assert.equal(data.holders[0].lookupStatus, "partial");
  assert.equal(data.holders[0].status, "unknown");
});

test("current draw month is null when the months reported by NS&I disagree", async (t) => {
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    const number = new URLSearchParams(init.body).get("field_premium_bond_number");
    return prizeResponse(number, "£25", number === "00123" ? "2026-11-01" : "2026-12-01");
  });
  const data = lookupData(
    await callTool("check_this_month", { holderNumbers: ["00123", "00456"] }),
    true,
  );
  assert.equal(data.drawMonth, null);
  assert.equal(data.drawDate, null);
  assert.ok(data.holders.every((holder) => !("drawMonth" in holder)));
});

test("paces starts across holders while keeping results in input order", async (t) => {
  const releaseFirst = Promise.withResolvers<void>();
  const releaseSecond = Promise.withResolvers<void>();
  const secondStarted = Promise.withResolvers<void>();
  const starts: number[] = [];
  const finished: string[] = [];
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    const number = new URLSearchParams(init.body).get("field_premium_bond_number");
    starts.push(Date.now());
    if (number === "00123") {
      await releaseFirst.promise;
    }
    if (number === "00456") {
      secondStarted.resolve();
      await releaseSecond.promise;
    }
    if (number === "00789") {
      releaseFirst.resolve();
    }
    finished.push(number);
    return prizeResponse(number);
  });
  const lookup = callTool("check_this_month", { holderNumbers: ["00123", "00456", "00789"] });
  await secondStarted.promise;
  // Both slots stay occupied longer than the interval before a third request could start.
  await new Promise((resolve) => setTimeout(resolve, 275));
  const startsWhileBothSlotsOccupied = starts.length;
  releaseSecond.resolve();
  const data = lookupData(await lookup, true);
  assert.equal(startsWhileBothSlotsOccupied, 2);
  assert.equal(data.drawMonth, null);
  assert.equal(data.drawDate, null);
  assert.equal(data.status, "no_wins_found");
  assert.equal(data.totalPence, 0);
  assert.ok(data.holders.every((holder) => holder.status === "no_win"));
  assert.deepEqual(finished, ["00456", "00789", "00123"]);
  assert.deepEqual(
    data.holders.map((holder) => holder.holderNumber),
    ["00123", "00456", "00789"],
  );
  assert.ok(starts[1] - starts[0] >= 250);
  assert.ok(starts[2] - starts[1] >= 250);
});

function prizeResponse(holderNumber: string, prize?: string, date = "2026-11-01") {
  return Response.json({
    status: prize ? "win" : "no_win",
    holder_number: holderNumber,
    header: "",
    tagline: "",
    history: prize ? [{ bond_number: "PRIZE", prize, date }] : [],
  });
}
