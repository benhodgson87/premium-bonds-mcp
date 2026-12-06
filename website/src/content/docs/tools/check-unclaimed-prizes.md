---
title: check_unclaimed_prizes
description: Check prizes NS&I lists as unclaimed for the holder.
---

Check prizes NS&I lists as unclaimed for the holder.

## Tool input

Supply your [holder’s number](/tools/#tool-input).

## Reading the result

Each listed prize has `isListedAsUnclaimed: true`. An empty `prizes` list means NS&I lists no unclaimed prizes for this holder.

## Example response

The tool returns this JSON in `structuredContent`. The bond numbers are fictional.

```json
{
  "retrievedAt": "2026-12-06T09:30:00.000Z",
  "prizes": [
    {
      "bondNumber": "EXAMPLE789",
      "amountPence": 2500,
      "drawMonth": "2023-08",
      "isListedAsUnclaimed": true
    }
  ],
  "totalPence": 2500
}
```
