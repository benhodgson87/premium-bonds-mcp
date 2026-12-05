---
title: check_prizes
description: Look up NS&I Premium Bonds prizes for a holder’s number.
---

Use `check_prizes` to look up recent Premium Bonds winnings or check the separate unclaimed prize list.

## Tool input

| Argument       | Type   | Details                                                                                                                                       |
| -------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `holderNumber` | String | Your NS&I Premium Bonds holder’s number. Keep any leading zeroes. If omitted, the tool uses the `Premium-Bonds-Holder-Number` request header. |
| `period`       | String | A lookup period from the table below. Defaults to `this_month`.                                                                               |

An explicit `holderNumber` takes precedence over the request header.

| Period            | What it checks                                                               |
| ----------------- | ---------------------------------------------------------------------------- |
| `this_month`      | This month’s draw.                                                           |
| `last_six_months` | Prizes from the last six months.                                             |
| `all`             | This month’s draw and the last six months, counting any matching prize once. |
| `unclaimed`       | Prizes NS&I lists as unclaimed.                                              |

### Example arguments

```json
{
  "holderNumber": "YOUR_HOLDER_NUMBER",
  "period": "this_month"
}
```

## Reading the result

- `prizes` lists the prizes found. Each prize includes its bond number and amount in pence.
- `totalPence` is the sum of the returned prizes. A value of `2500` means £25.
- For `all`, check `checks.thisMonth` and `checks.lastSixMonths` before interpreting the total. If one lookup fails, the total covers only the successful lookup.
- An empty `unclaimed` list means NS&I listed no unclaimed prizes for that holder.
