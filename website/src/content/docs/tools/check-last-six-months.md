---
title: check_last_six_months
description: Get NS&I Premium Bonds prizes from the last six months.
---

Get NS&I Premium Bonds prizes from the last six months.

## Tool input

Supply your [holder’s number](/tools/#tool-input).

## Reading the result

Each prize includes its draw month and amount in pence. `NO_WIN` means NS&I listed no wins in the period.

## Example response

The tool returns this JSON in `structuredContent`. The bond numbers are fictional.

```json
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
  "totalPence": 7500
}
```
