---
title: check_this_month
description: Get NS&I Premium Bonds prizes for this month’s draw.
---

Get NS&I Premium Bonds prizes for this month’s draw.

## Tool input

Supply one or more [holder numbers](/tools/#tool-input).

## Reading the result

Each holder result includes the draw month when NS&I provides it, plus any prizes and their amounts in pence. Use [`lookupStatus`](/tools/#lookup-results) before reporting the total.

## Example response

The tool returns this JSON in `structuredContent`. The holder and bond numbers are fictional.

```json
{
  "retrievedAt": "2026-12-06T09:30:00.000Z",
  "drawMonth": "2026-12",
  "prizes": [
    {
      "bondNumber": "EXAMPLE123",
      "amountPence": 2500
    }
  ],
  "totalPence": 2500,
  "lookupStatus": "complete",
  "status": "wins_found",
  "holders": [
    {
      "status": "WIN",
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
