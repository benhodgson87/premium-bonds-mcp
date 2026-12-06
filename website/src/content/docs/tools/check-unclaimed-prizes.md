---
title: check_unclaimed_prizes
description: Check prizes NS&I lists as unclaimed for the holder.
---

Check prizes NS&I lists as unclaimed for the holder.

## Tool input

Supply one or more [holder numbers](/tools/#tool-input).

## Reading the result

Each holder with a successful lookup gets a `prizes` list. An empty list means NS&I listed no unclaimed prizes for that holder. Use [`lookupStatus`](/tools/#lookup-results) before reporting the overall result.

## Example response

The tool returns this JSON in `structuredContent`. The holder and bond numbers are fictional.

```json
{
  "retrievedAt": "2026-12-06T09:30:00.000Z",
  "prizes": [
    {
      "bondNumber": "EXAMPLE789",
      "amountPence": 2500,
      "drawMonth": "2023-08"
    }
  ],
  "totalPence": 2500,
  "lookupStatus": "complete",
  "status": "wins_found",
  "holders": [
    {
      "retrievedAt": "2026-12-06T09:30:00.000Z",
      "prizes": [
        {
          "bondNumber": "EXAMPLE789",
          "amountPence": 2500,
          "drawMonth": "2023-08"
        }
      ],
      "totalPence": 2500,
      "holderNumber": "002345678",
      "lookupStatus": "complete"
    }
  ]
}
```
