import {
  PremiumBondsError,
  type ErrorCode,
  type LastSixMonthsResult,
  type PrizeStatus,
  type PrizesResult,
  type ThisMonthsDrawResult,
} from "premium-bonds-client";

type PrizeResult<Status = PrizeStatus> =
  | ((Omit<ThisMonthsDrawResult, "status"> | Omit<LastSixMonthsResult, "status">) & {
      status: Status;
    })
  | PrizesResult
  | Omit<LastSixMonthsResult, "status">;
type LookupError = { code: ErrorCode | "lookup_failed"; httpStatus?: number };
type RecentErrors = Partial<Record<keyof PrizesResult["checks"], LookupError>>;

export type HolderResult = { holderNumber: string } & (
  | (PrizeResult<Lowercase<PrizeStatus>> & { lookupStatus: "complete" })
  | (PrizesResult & { lookupStatus: "partial"; errors: RecentErrors })
  | { lookupStatus: "failed"; totalPence: null; error: LookupError }
  | { lookupStatus: "failed"; totalPence: null; errors: RecentErrors }
);

const prizeStatuses = {
  WIN: "win",
  NO_WIN: "no_win",
} as const satisfies Record<PrizeStatus, Lowercase<PrizeStatus>>;

export function holderSuffix(holderNumber: string): string {
  return holderNumber.slice(Math.max(1, holderNumber.length - 4));
}

function lookupError(error: unknown): LookupError {
  if (!(error instanceof PremiumBondsError)) {
    return { code: "lookup_failed" };
  }
  return {
    code: error.code,
    ...(error.httpStatus !== undefined && { httpStatus: error.httpStatus }),
  };
}

export async function checkHolder(
  holderNumber: string,
  lookup: () => Promise<PrizeResult>,
  isRecent: boolean,
): Promise<HolderResult> {
  try {
    const result = await lookup();
    if ("checks" in result) {
      const { thisMonth, lastSixMonths } = result.checks;
      if (thisMonth.status === "ERROR" || lastSixMonths.status === "ERROR") {
        return {
          ...result,
          holderNumber,
          lookupStatus: "partial",
          errors: {
            ...(thisMonth.status === "ERROR" && { thisMonth: thisMonth.error }),
            ...(lastSixMonths.status === "ERROR" && { lastSixMonths: lastSixMonths.error }),
          },
        };
      }
    }
    const holder = { holderNumber, lookupStatus: "complete" } as const;
    return "status" in result
      ? { ...result, ...holder, status: prizeStatuses[result.status] }
      : { ...result, ...holder };
  } catch (error) {
    const failure = { holderNumber, lookupStatus: "failed", totalPence: null } as const;
    // The client rejects with errors in this-month, six-month order when both checks fail.
    if (isRecent && error instanceof AggregateError && error.errors.length === 2) {
      return {
        ...failure,
        errors: {
          thisMonth: lookupError(error.errors[0]),
          lastSixMonths: lookupError(error.errors[1]),
        },
      };
    }
    return { ...failure, error: lookupError(error) };
  }
}

const sterling = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });

export function formatLookupResult(holders: HolderResult[], subject: string) {
  const hasSuccess = holders.some((holder) => holder.lookupStatus !== "failed");
  const lookupStatus = holders.every((holder) => holder.lookupStatus === "complete")
    ? "complete"
    : hasSuccess
      ? "partial"
      : "failed";
  const totalPence = hasSuccess
    ? holders.reduce((total, holder) => total + (holder.totalPence ?? 0), 0)
    : null;
  const hasPrizes = holders.some((holder) => "prizes" in holder && holder.prizes.length > 0);
  const status = !hasSuccess ? "unknown" : hasPrizes ? "wins_found" : "no_wins_found";

  const structuredContent = {
    lookupStatus,
    status,
    totalPence,
    holders,
  } as const;
  const json = { type: "text", text: JSON.stringify(structuredContent) } as const;
  if (lookupStatus === "complete") {
    return { response: { isError: false, content: [json], structuredContent } };
  }

  const failures = holders.flatMap((holder, i) =>
    describeFailures(holder, subject, holders.length > 1 ? i + 1 : undefined),
  );
  const summary =
    totalPence === null
      ? "Lookup failed. No winnings total could be confirmed."
      : totalPence === 0
        ? "Partial result. No wins were confirmed in the checks that completed."
        : `Partial result. ${sterling.format(totalPence / 100).replace(/\.00$/, "")} confirmed so far.`;
  const text = [
    summary,
    ...failures.map(({ text }) => text),
    ...(hasSuccess ? ["The total may be incomplete."] : []),
  ].join(" ");
  return {
    reason: failures[0]?.code,
    response: {
      isError: lookupStatus === "failed",
      content: [{ type: "text" as const, text }, json],
      structuredContent,
    },
  };
}

function describeFailures(holder: HolderResult, subject: string, position?: number) {
  const failures: Array<{ subject: string; error: LookupError }> = [];
  const suffix = holderSuffix(holder.holderNumber);
  const label = ["holder", position, suffix && `ending in ${suffix}`].filter(Boolean).join(" ");
  if ("error" in holder) {
    failures.push({ subject, error: holder.error });
  }
  if ("errors" in holder) {
    const { thisMonth, lastSixMonths } = holder.errors;
    if (thisMonth) {
      failures.push({ subject: "this month’s draw", error: thisMonth });
    }
    if (lastSixMonths) {
      failures.push({ subject: "the six-month prize history", error: lastSixMonths });
    }
  }
  return failures.map(({ subject, error }) => {
    const reason =
      error.code === "timeout" ? "NS&I timed out" : `the lookup failed (${error.code})`;
    return { code: error.code, text: `Could not check ${subject} for ${label} because ${reason}.` };
  });
}
