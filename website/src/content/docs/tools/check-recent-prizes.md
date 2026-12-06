---
title: check_recent_prizes
description: Combine this month’s draw and the last six months of prizes, counting each matching prize once. Check for partial failures before using the total.
---

Combine this month’s draw and the last six months of prizes, counting each matching prize once. Check for partial failures before using the total.

## Tool input

Supply one or more [holder numbers](/tools/#tool-input).

## Reading the result

The tool checks this month’s draw and the six-month history for each holder. If one check fails, that holder’s `errors.thisMonth` or `errors.lastSixMonths` records the error and `prizes` contains any confirmed winnings. Each prize includes its [draw date](/tools/#lookup-results). Use [`check_unclaimed_prizes`](/tools/check-unclaimed-prizes/) to check the separate unclaimed list.

## Example response

The first MCP text block summarises the partial result. The JSON follows in a second text block and in `structuredContent`. The holder and bond numbers are fictional.

> Partial result. £50 confirmed so far. Could not check this month’s draw for holder ending in 5678 because NS&I timed out. The total may be incomplete.

```json
{
  "lookupStatus": "partial",
  "status": "wins_found",
  "totalPence": 5000,
  "holders": [
    {
      "prizes": [
        {
          "bondNumber": "EXAMPLE456",
          "amountPence": 5000,
          "drawMonth": "2027-01",
          "isThisMonthsDraw": null,
          "drawDate": "2027-01-04"
        }
      ],
      "checks": {
        "thisMonth": {
          "status": "ERROR",
          "error": {
            "code": "timeout"
          }
        },
        "lastSixMonths": {
          "status": "OK",
          "retrievedAt": "2027-02-01T09:30:00.300Z"
        }
      },
      "totalPence": 5000,
      "holderNumber": "002345678",
      "lookupStatus": "partial",
      "status": "win",
      "errors": {
        "thisMonth": {
          "code": "timeout"
        }
      }
    }
  ]
}
```
