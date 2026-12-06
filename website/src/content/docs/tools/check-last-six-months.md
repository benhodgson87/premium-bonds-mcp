---
title: check_last_six_months
description: Get NS&I Premium Bonds prizes from the last six months.
---

Get NS&I Premium Bonds prizes from the last six months.

## Tool input

Supply one or more [holder numbers](/tools/#tool-input).

## Reading the result

Each prize includes its draw month, [draw date](/tools/#lookup-results) and amount in pence. Use [`lookupStatus`](/tools/#lookup-results) to check whether every holder’s prize history was available.

## Example response

The tool returns this JSON in `structuredContent`. The holder and bond numbers are fictional.

```json
{
  "lookupStatus": "complete",
  "status": "wins_found",
  "totalPence": 7500,
  "holders": [
    {
      "status": "win",
      "retrievedAt": "2027-01-04T09:30:00.000Z",
      "prizes": [
        {
          "bondNumber": "EXAMPLE123",
          "amountPence": 2500,
          "drawMonth": "2027-01",
          "drawDate": "2027-01-04"
        },
        {
          "bondNumber": "EXAMPLE456",
          "amountPence": 5000,
          "drawMonth": "2026-12",
          "drawDate": null
        }
      ],
      "totalPence": 7500,
      "holderNumber": "002345678",
      "lookupStatus": "complete"
    }
  ]
}
```
