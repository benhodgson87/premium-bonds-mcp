import {
  PremiumBondsError,
  type ErrorCode,
  type LastSixMonthsResult,
  type PrizesResult,
  type ThisMonthsDrawResult,
} from "premium-bonds-client";
import { getDrawDate } from "./draw-dates.js";
import type { PrizeToolName } from "./server.js";

type PrizeDetails =
  | Omit<ThisMonthsDrawResult, "status">
  | PrizesResult
  | Omit<LastSixMonthsResult, "status">;
type LookupError = { code: ErrorCode | "lookup_failed"; httpStatus?: number };
type RecentErrors = Partial<Record<keyof PrizesResult["checks"], LookupError>>;

export type HolderResult = { holderNumber: string } & (
  | (PrizeDetails & { lookupStatus: "complete"; status: "win" | "no_win" })
  | (PrizesResult & { lookupStatus: "partial"; status: "win" | "unknown"; errors: RecentErrors })
  | ({ lookupStatus: "failed"; status: "unknown"; totalPence: null } & (
      | { error: LookupError }
      | { errors: RecentErrors }
    ))
);

function holderSuffix(holderNumber: string): string {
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
  lookup: () => Promise<PrizeDetails>,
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
          status: result.prizes.length > 0 ? "win" : "unknown",
          errors: {
            ...(thisMonth.status === "ERROR" && { thisMonth: thisMonth.error }),
            ...(lastSixMonths.status === "ERROR" && { lastSixMonths: lastSixMonths.error }),
          },
        };
      }
    }
    return {
      ...result,
      holderNumber,
      lookupStatus: "complete",
      status: result.prizes.length > 0 ? "win" : "no_win",
    };
  } catch (error) {
    const failure = {
      holderNumber,
      lookupStatus: "failed",
      status: "unknown",
      totalPence: null,
    } as const;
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

export function formatLookupResult(holders: HolderResult[], tool: PrizeToolName, subject: string) {
  const hasSuccess = holders.some((holder) => holder.lookupStatus !== "failed");
  const lookupStatus = holders.every((holder) => holder.lookupStatus === "complete")
    ? "complete"
    : hasSuccess
      ? "partial"
      : "failed";
  const totalPence = hasSuccess
    ? holders.reduce((total, holder) => total + (holder.totalPence ?? 0), 0)
    : null;
  const hasPrizes = holders.some((holder) => holder.status === "win");
  const status = !hasSuccess ? "unknown" : hasPrizes ? "wins_found" : "no_wins_found";

  const checksPerHolder = tool === "check_recent_prizes" ? 2 : 1;
  const failedCheckCount = holders.reduce((count, holder) => {
    if (holder.lookupStatus === "failed") {
      return count + checksPerHolder;
    }
    if (holder.lookupStatus === "partial") {
      return count + Object.keys(holder.errors).length;
    }
    return count;
  }, 0);
  const counts = {
    failedCheckCount,
    successfulCheckCount: holders.length * checksPerHolder - failedCheckCount,
  };

  const isMonthly = tool === "check_this_month";
  const drawMonth = isMonthly ? agreedDrawMonth(holders) : null;
  const structuredContent = {
    lookupStatus,
    status,
    totalPence,
    ...(isMonthly && { drawMonth, drawDate: getDrawDate(drawMonth) }),
    holders: holders.map((holder) => {
      if ("drawMonth" in holder) {
        const { drawMonth: _drawMonth, ...details } = holder;
        return details;
      }
      if (!isMonthly && "prizes" in holder) {
        return {
          ...holder,
          prizes: holder.prizes.map((prize) => ({
            ...prize,
            drawDate: getDrawDate("drawMonth" in prize ? prize.drawMonth : null),
          })),
        };
      }
      return holder;
    }),
  } as const;
  const json = { type: "text", text: JSON.stringify(structuredContent) } as const;
  if (lookupStatus === "complete") {
    return {
      ...counts,
      reason: undefined,
      response: { isError: false, content: [json], structuredContent },
    };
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
    ...counts,
    reason: failures[0]?.code,
    response: {
      isError: lookupStatus === "failed",
      content: [{ type: "text" as const, text }, json],
      structuredContent,
    },
  };
}

function agreedDrawMonth(holders: HolderResult[]): string | null {
  const months = new Set(
    holders.flatMap((holder) =>
      "drawMonth" in holder && holder.drawMonth ? [holder.drawMonth] : [],
    ),
  );
  return months.size === 1 ? [...months][0] : null;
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
