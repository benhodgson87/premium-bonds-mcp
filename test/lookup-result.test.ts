import assert from "node:assert/strict";
import test from "node:test";
import { PremiumBondsError, type Check, type PrizesResult } from "premium-bonds-client";
import { checkHolder, formatLookupResult } from "../src/lookup-result.ts";

const retrievedAt = "2026-12-06T12:00:00.000Z";

test("reports the draw month and date once for a monthly lookup", () => {
  const noWin = {
    holderNumber: "00123",
    lookupStatus: "complete" as const,
    status: "no_win" as const,
    totalPence: 0,
    prizes: [],
    retrievedAt,
  };
  const win = {
    ...noWin,
    holderNumber: "00456",
    status: "win" as const,
    totalPence: 2500,
    prizes: [{ bondNumber: "EXAMPLE", amountPence: 2500 }],
  };
  const result = formatLookupResult(
    [
      { ...noWin, drawMonth: null },
      { ...win, drawMonth: "2027-01" },
    ],
    "check_this_month",
    "this month’s draw",
  );

  assert.equal(result.response.isError, false);
  assert.equal(result.response.content.length, 1);
  assert.deepEqual(result.response.structuredContent, {
    lookupStatus: "complete",
    status: "wins_found",
    totalPence: 2500,
    drawMonth: "2027-01",
    drawDate: "2027-01-04",
    holders: [noWin, win],
  });
  assert.equal(result.successfulCheckCount, 2);
  assert.equal(result.failedCheckCount, 0);

  for (const drawMonth of ["2026-12", null]) {
    const result = formatLookupResult(
      [{ ...noWin, drawMonth }],
      "check_this_month",
      "this month’s draw",
    );
    assert.equal(result.response.structuredContent.drawMonth, drawMonth);
    assert.equal(result.response.structuredContent.drawDate, null);
  }
});

test("aggregates complete, partial and failed recent lookups and counts each check", async () => {
  const successfulCheck: Check = { status: "OK", retrievedAt };
  const historicalError = { code: "http", httpStatus: 503 } as const;
  const winningLookup: PrizesResult = {
    prizes: [
      {
        bondNumber: "EXAMPLE",
        amountPence: 7550,
        drawMonth: "2027-05",
        isThisMonthsDraw: false,
      },
    ],
    totalPence: 7550,
    checks: { thisMonth: successfulCheck, lastSixMonths: successfulCheck },
  };
  const holders = await Promise.all([
    checkHolder("002345678", async () => winningLookup, true),
    checkHolder(
      "003456789",
      async () => ({
        prizes: [],
        totalPence: 0,
        checks: {
          thisMonth: successfulCheck,
          lastSixMonths: { status: "ERROR", error: historicalError },
        },
      }),
      true,
    ),
    checkHolder(
      "004567890",
      async () => {
        throw new AggregateError([
          new PremiumBondsError("timeout", "Private transport detail"),
          new Error("Private unexpected error"),
        ]);
      },
      true,
    ),
  ]);
  const result = formatLookupResult(holders, "check_recent_prizes", "recent prizes");

  assert.deepEqual(
    holders.map(({ lookupStatus, status }) => [lookupStatus, status]),
    [
      ["complete", "win"],
      ["partial", "unknown"],
      ["failed", "unknown"],
    ],
  );
  assert.ok("errors" in holders[1] && "errors" in holders[2]);
  assert.deepEqual(holders[1].errors, { lastSixMonths: historicalError });
  assert.deepEqual(holders[2].errors, {
    thisMonth: { code: "timeout" },
    lastSixMonths: { code: "lookup_failed" },
  });
  assert.equal(result.successfulCheckCount, 3);
  assert.equal(result.failedCheckCount, 3);
  assert.equal(result.reason, "http");
  assert.equal(result.response.isError, false);
  assert.deepEqual(result.response.structuredContent, {
    lookupStatus: "partial",
    status: "wins_found",
    totalPence: 7550,
    holders: [
      {
        ...holders[0],
        prizes: [{ ...winningLookup.prizes[0], drawDate: "2027-05-04" }],
      },
      holders[1],
      holders[2],
    ],
  });
  const [summary, json] = result.response.content;
  assert.match(summary.text, /£75\.50 confirmed so far/);
  assert.match(summary.text, /six-month prize history for holder 2 ending in 6789/);
  assert.match(summary.text, /this month’s draw for holder 3 ending in 7890/);
  assert.doesNotMatch(summary.text, /003456789|004567890/);
  assert.doesNotMatch(json.text, /Private/);
  assert.deepEqual(JSON.parse(json.text), result.response.structuredContent);
});

test("unexpected single-check errors expose a safe code and no confirmed total", async () => {
  const holder = await checkHolder(
    "00123",
    async () => {
      throw new Error("Private unexpected error");
    },
    false,
  );
  assert.deepEqual(holder, {
    holderNumber: "00123",
    lookupStatus: "failed",
    status: "unknown",
    totalPence: null,
    error: { code: "lookup_failed" },
  });

  const result = formatLookupResult([holder], "check_unclaimed_prizes", "unclaimed prizes");
  assert.equal(result.response.isError, true);
  assert.equal(result.response.structuredContent.totalPence, null);
  assert.equal(result.successfulCheckCount, 0);
  assert.equal(result.failedCheckCount, 1);
  assert.match(result.response.content[0].text, /No winnings total could be confirmed/);
  assert.doesNotMatch(JSON.stringify(result), /Private unexpected error/);
});

test("adds dates to historical and unclaimed prizes when the draw month is covered", () => {
  const prizes = [
    { bondNumber: "EXAMPLE123", amountPence: 2500, drawMonth: "2027-01" },
    { bondNumber: "EXAMPLE456", amountPence: 5000, drawMonth: "2026-12" },
  ];
  const holder = {
    holderNumber: "00123",
    lookupStatus: "complete" as const,
    status: "win" as const,
    totalPence: 7500,
    retrievedAt,
    prizes,
  };

  for (const tool of ["check_last_six_months", "check_unclaimed_prizes"] as const) {
    const { response } = formatLookupResult([holder], tool, "prizes");
    assert.deepEqual(response.structuredContent.holders, [
      {
        ...holder,
        prizes: [
          { ...prizes[0], drawDate: "2027-01-04" },
          { ...prizes[1], drawDate: null },
        ],
      },
    ]);
  }
});
