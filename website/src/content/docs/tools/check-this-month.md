---
title: check_this_month
description: Get NS&I Premium Bonds prizes for this month’s draw.
---

Get NS&I Premium Bonds prizes for this month’s draw.

## Tool input

Supply one or more [holder numbers](/tools/#tool-input).

## Reading the result

`drawMonth` is shared across the batch and appears at the top level. It is `null` when NS&I supplies no month or reports conflicting months. The shared [`drawDate`](/tools/#lookup-results) also appears at the top level. Each holder result contains that holder’s prizes. Use [`lookupStatus`](/tools/#lookup-results) before reporting the total.

## Example response

The tool returns this JSON in `structuredContent`. The holder and bond numbers are fictional.

```json
{
  "lookupStatus": "complete",
  "status": "wins_found",
  "totalPence": 2500,
  "drawMonth": "2027-01",
  "drawDate": "2027-01-04",
  "holders": [
    {
      "status": "win",
      "retrievedAt": "2027-01-04T09:30:00.000Z",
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
