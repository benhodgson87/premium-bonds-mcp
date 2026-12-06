---
title: Tools
description: Browse the available Premium Bonds MCP tools.
---

| Tool                                                       | What it checks          |
| ---------------------------------------------------------- | ----------------------- |
| [`check_this_month`](/tools/check-this-month/)             | This month’s draw       |
| [`check_last_six_months`](/tools/check-last-six-months/)   | Six-month prize history |
| [`check_unclaimed_prizes`](/tools/check-unclaimed-prizes/) | Unclaimed prizes        |
| [`check_recent_prizes`](/tools/check-recent-prizes/)       | Combined recent prizes  |

## Tool input

Every tool accepts one `holderNumber` or an array of up to ten `holderNumbers`. Pass numbers as strings to retain leading zeroes. Duplicate entries are checked once. An explicit argument takes precedence over the `Premium-Bonds-Holder-Number` request header.

```json
{
  "holderNumber": "YOUR_HOLDER_NUMBER"
}
```

To check more than one holder in a call, pass an array.

```json
{
  "holderNumbers": ["002345678", "003456789"]
}
```

## Lookup results

Prize amounts and totals are in pence. A value of `2500` means £25. Read `lookupStatus` before reporting the total.

| `lookupStatus` | Meaning                           | `totalPence`                                |
| -------------- | --------------------------------- | ------------------------------------------- |
| `complete`     | Every requested lookup succeeded. | Confirmed total, including zero.            |
| `partial`      | Some requested lookups failed.    | Confirmed amount so far, which can be zero. |
| `failed`       | Every requested lookup failed.    | `null`                                      |

The top-level `status` describes the winnings from completed checks. It can be `wins_found`, `no_wins_found` or `unknown`. Report a confirmed no-win result only when `lookupStatus` is `complete`. For example, a zero total with `partial` means there were no wins in the checks that finished and some checks could not be completed.

Each entry in `holders` has its own `lookupStatus` and total, with prizes and check details for that holder. This structure also applies to single-holder requests. Single-period tools put a failed lookup under `error`. The combined tool identifies failed checks under `errors.thisMonth` and `errors.lastSixMonths`. Holder numbers from the request header appear masked in the response.

This month’s draw and six-month history return a holder-level `status` of `win` or `no_win` when the lookup succeeds.

Partial and failed lookups start with a plain-English MCP text block, followed by JSON. The JSON also appears in `structuredContent`. The MCP result marks failed lookups and invalid inputs with `isError: true`. Partial lookups have `isError: false`.
