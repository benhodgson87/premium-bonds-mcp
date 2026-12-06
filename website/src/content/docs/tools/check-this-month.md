---
title: check_this_month
description: Get NS&I Premium Bonds prizes for this month’s draw.
---

Get NS&I Premium Bonds prizes for this month’s draw.

## Tool input

Supply one or more [holder numbers](/tools/#tool-input).

## Reading the result

Each holder result includes its reported draw month and any prizes. The top-level `drawMonth` is set when the months supplied by NS&I agree. It is `null` when none are supplied or the reported months differ. Use [`lookupStatus`](/tools/#lookup-results) before reporting the total.

## Example response

The tool returns this JSON in `structuredContent`. The holder and bond numbers are fictional.

```json
{
  "lookupStatus": "complete",
  "status": "wins_found",
  "totalPence": 2500,
  "drawMonth": "2026-12",
  "holders": [
    {
      "status": "win",
      "retrievedAt": "2026-12-06T09:30:00.000Z",
      "drawMonth": "2026-12",
      "prizes": [
        {
          "bondNumber": "EXAMPLE123",
          "amountPence": 2500
        }
      ],
      "totalPence": 2500,
      "holderNumber": "002345678",
      "lookupStatus": "complete"
    }
  ]
}
```
