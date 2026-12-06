---
title: check_last_six_months
description: Get NS&I Premium Bonds prizes from the last six months.
---

Get NS&I Premium Bonds prizes from the last six months.

## Tool input

Supply one or more [holder numbers](/tools/#tool-input).

## Reading the result

Each prize includes its draw month and amount in pence. Use [`lookupStatus`](/tools/#lookup-results) to check whether every holder’s prize history was available.

## Example response

The tool returns this JSON in `structuredContent`. The holder and bond numbers are fictional.

```json
{
  "retrievedAt": "2026-12-06T09:30:00.000Z",
  "prizes": [
    {
      "bondNumber": "EXAMPLE123",
      "amountPence": 2500,
      "drawMonth": "2026-12"
    },
    {
      "bondNumber": "EXAMPLE456",
      "amountPence": 5000,
      "drawMonth": "2026-11"
    }
  ],
  "totalPence": 7500,
  "lookupStatus": "complete",
  "status": "wins_found",
  "holders": [
    {
      "status": "WIN",
      "retrievedAt": "2026-12-06T09:30:00.000Z",
      "prizes": [
        {
          "bondNumber": "EXAMPLE123",
          "amountPence": 2500,
          "drawMonth": "2026-12"
        },
        {
          "bondNumber": "EXAMPLE456",
          "amountPence": 5000,
          "drawMonth": "2026-11"
        }
      ],
      "totalPence": 7500,
      "holderNumber": "002345678",
      "lookupStatus": "complete"
    }
  ]
}
```
