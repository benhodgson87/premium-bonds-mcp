---
title: Tools
description: Browse the available Premium Bonds MCP tools.
---

| Tool                                                             | What it checks             |
| ---------------------------------------------------------------- | -------------------------- |
| [`check_this_month`](/tools/check-this-month/)                   | This month’s draw          |
| [`check_last_six_months`](/tools/check-last-six-months/)         | Six-month prize history    |
| [`check_unclaimed_prizes`](/tools/check-unclaimed-prizes/)       | Unclaimed prizes           |
| [`check_recent_prizes`](/tools/check-recent-prizes/)             | Combined recent prizes     |
| [`get_draw_dates`](/tools/get-draw-dates/)                       | Published draw dates       |
| [`get_next_draw_date`](/tools/get-next-draw-date/)               | Next scheduled draw        |
| [`get_most_recent_draw_date`](/tools/get-most-recent-draw-date/) | Most recent scheduled draw |

## Tool input

Each prize lookup tool requires a `holderNumbers` array with one to five distinct holder numbers. Use strings to preserve leading zeroes. The server trims surrounding whitespace and checks duplicate entries once. Holder results follow the order of first appearance.

```json
{
  "holderNumbers": ["002345678"]
}
```

Include additional numbers in the same array to check multiple holders.

```json
{
  "holderNumbers": ["002345678", "003456789"]
}
```

The [draw calendar](/tools/get-draw-dates/) and the next and most recent draw tools require no input.

## Lookup results

Prize amounts and totals are in pence. A value of `2500` means £25. Read `lookupStatus` before reporting the total.

| `lookupStatus` | Meaning                           | `totalPence`                                |
| -------------- | --------------------------------- | ------------------------------------------- |
| `complete`     | Every requested lookup succeeded. | Confirmed total, including zero.            |
| `partial`      | Some requested lookups failed.    | Confirmed amount so far, which can be zero. |
| `failed`       | Every requested lookup failed.    | `null`                                      |

The top-level `status` describes the winnings from completed checks. It can be `wins_found`, `no_wins_found` or `unknown`. Report a confirmed no-win result only when `lookupStatus` is `complete`. For example, a zero total with `partial` means there were no wins in the checks that finished and some checks could not be completed.

Each entry in `holders` includes the holder number, its own `lookupStatus` and total, and any prizes and check details. Single-period tools put a failed lookup under `error`. The combined tool identifies failed checks under `errors.thisMonth` and `errors.lastSixMonths`.

Each holder has a `status` of `win` when a prize is confirmed, `no_win` when every check completed without a prize, or `unknown` when checks are incomplete and no prize was confirmed.

Partial and failed lookups start with a plain-English MCP text block, followed by JSON. The JSON also appears in `structuredContent`. The MCP result marks failed lookups and invalid inputs with `isError: true`. Partial lookups have `isError: false`.
