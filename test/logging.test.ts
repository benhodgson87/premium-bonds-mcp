import assert from "node:assert/strict";
import test from "node:test";

test("logs dedicated tool names and safe metadata for successful and failed lookups", async (t) => {
  const lines: string[] = [];
  const capture = (line: string) => {
    lines.push(line);
  };
  t.mock.method(console, "log", capture);
  t.mock.method(console, "warn", capture);
  t.mock.method(console, "error", capture);
  const { default: worker } = await import("../src/index.ts");

  const holderFromHeader = "synthetic-header-holder";
  const holderFromArgument = "synthetic-argument-holder";
  const bondNumber = "synthetic-prize-bond";
  const rawResponseMarker = "synthetic-upstream-body";
  const rawErrorMarker = "synthetic-upstream-error";

  t.mock.method(globalThis, "fetch", async (_url, init) => {
    const holderNumber = new URLSearchParams(init.body).get("field_premium_bond_number");
    if (holderNumber === holderFromArgument) {
      throw new Error(`${rawErrorMarker}: ${holderNumber}`);
    }

    return Response.json({
      status: "win",
      holder_number: holderNumber,
      header: rawResponseMarker,
      tagline: "",
      history: [{ bond_number: bondNumber, prize: "£137.42", date: "2026-11-01" }],
    });
  });

  const lookUp = (name: "check_this_month" | "check_last_six_months", holderNumber?: string) =>
    worker.fetch(
      new Request("https://premium-bonds-mcp.example/mcp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          "Premium-Bonds-Holder-Number": holderFromHeader,
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: { name, arguments: { holderNumber } },
        }),
      }),
    );

  const [success, failure] = await Promise.all([
    lookUp("check_this_month"),
    lookUp("check_last_six_months", holderFromArgument),
  ]);
  const successResult = (await success.json()).result;
  assert.equal(successResult.structuredContent.prizes[0].bondNumber, bondNumber);
  assert.equal((await failure.json()).result.isError, true);

  const records = lines.map((line) => JSON.parse(line));
  for (const record of records) {
    const allowedFields = [
      "level",
      "message",
      "event",
      "timestamp",
      "reqId",
      "status",
      "durationMs",
      "tool",
      "outcome",
      "reason",
    ];
    assert.ok(Object.keys(record).every((field) => allowedFields.includes(field)));
  }
  const lookupLogs = records.filter(
    (record) => record.event === "premium_bonds.prize_lookup.completed",
  );
  const requestLogs = records.filter(
    (record) => record.event === "premium_bonds.mcp.request.completed",
  );
  assert.equal(lookupLogs.length, 2);
  assert.equal(requestLogs.length, 2);
  for (const record of lookupLogs) {
    assert.equal(record.message, `MCP: Tool completed [${record.tool}]`);
  }
  for (const record of requestLogs) {
    assert.equal(record.message, "MCP: Request completed");
  }
  assert.deepEqual(lookupLogs.map(({ tool, outcome }) => [tool, outcome]).sort(), [
    ["check_last_six_months", "error"],
    ["check_this_month", "ok"],
  ]);
  assert.equal(new Set(lookupLogs.map((record) => record.reqId)).size, 2);
  assert.deepEqual(
    lookupLogs.map((record) => record.reqId).sort(),
    requestLogs.map((record) => record.reqId).sort(),
  );
  assert.equal(lookupLogs.find((record) => record.outcome === "error")?.reason, "network");
  for (const privateValue of [
    holderFromHeader,
    holderFromArgument,
    bondNumber,
    rawResponseMarker,
    rawErrorMarker,
  ]) {
    assert.ok(!lines.join("\n").includes(privateValue));
  }
});
