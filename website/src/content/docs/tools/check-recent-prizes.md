---
title: check_recent_prizes
description: Combine this month’s draw and the last six months of prizes, counting each matching prize once. Check for partial failures before using the total.
---

Combine this month’s draw and the last six months of prizes, counting each matching prize once. Check for partial failures before using the total.

## Tool input

Supply your [holder’s number](/tools/#tool-input).

## Reading the result

Check `checks.thisMonth` and `checks.lastSixMonths` before using `totalPence`. If one lookup fails, the total includes only prizes from the successful lookup. Use [`check_unclaimed_prizes`](/tools/check-unclaimed-prizes/) to check the separate unclaimed list.

## Example response

The tool returns this JSON in `structuredContent`. The bond numbers are fictional.

```json
{
  "prizes": [
    {
      "bondNumber": "EXAMPLE123",
      "amountPence": 2500,
      "drawMonth": "2026-12",
      "isThisMonthsDraw": true
    },
    {
      "bondNumber": "EXAMPLE456",
      "amountPence": 5000,
      "drawMonth": "2026-11",
      "isThisMonthsDraw": false
    }
  ],
  "totalPence": 7500,
  "checks": {
    "thisMonth": {
      "status": "OK",
      "retrievedAt": "2026-12-06T09:30:00.000Z"
    },
    "lastSixMonths": {
      "status": "OK",
      "retrievedAt": "2026-12-06T09:30:00.300Z"
    }
  }
}
```
