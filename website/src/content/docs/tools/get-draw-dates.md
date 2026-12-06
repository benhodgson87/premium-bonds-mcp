---
title: get_draw_dates
description: Retrieve the published NS&I Premium Bonds draw calendar.
---

Retrieve the published Premium Bonds draw dates in chronological order. The calendar currently covers January to December 2027.

## Tool input

No arguments are required.

## Reading the result

Each entry in `draws` pairs a `drawMonth` in `YYYY-MM` format with its `drawDate` in `YYYY-MM-DD` format.

## Example response

The response appears in `structuredContent` and in a text block. This example shows the first two entries.

```json
{
  "draws": [
    {
      "drawMonth": "2027-01",
      "drawDate": "2027-01-04"
    },
    {
      "drawMonth": "2027-02",
      "drawDate": "2027-02-01"
    }
  ]
}
```
