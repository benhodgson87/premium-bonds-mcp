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

Every tool accepts the same input. Pass `holderNumber` as a string to retain leading zeroes, or supply the `Premium-Bonds-Holder-Number` request header. An explicit argument takes precedence over the header.

```json
{
  "holderNumber": "YOUR_HOLDER_NUMBER"
}
```

Prize amounts and totals are in pence. A value of `2500` means £25.
