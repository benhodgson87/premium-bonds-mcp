---
title: check_this_month
description: Get NS&I Premium Bonds prizes for this month’s draw.
---

Get NS&I Premium Bonds prizes for this month’s draw.

## Tool input

Supply your [holder’s number](/tools/#tool-input).

## Reading the result

The result includes the draw month, prizes and total in pence. `NO_WIN` means NS&I listed no wins for this draw.

## Example response

The tool returns this JSON in `structuredContent`. The bond numbers are fictional.

```json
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
  "totalPence": 2500
}
```
