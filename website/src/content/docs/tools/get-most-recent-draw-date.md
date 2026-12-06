---
title: get_most_recent_draw_date
description: Get the latest scheduled draw on or before today using the London date.
---

Get the latest scheduled draw on or before today using the London date. The [full calendar](/tools/get-draw-dates/) shows which dates are available.

## Tool input

No arguments are required.

## Reading the result

The response contains a `draw` with a `drawMonth` in `YYYY-MM` format and a `drawDate` in `YYYY-MM-DD` format. It returns `{"draw": null}` if there is no draw on or before today in the published calendar.

## Example response

```json
{
  "draw": {
    "drawMonth": "2027-08",
    "drawDate": "2027-08-02"
  }
}
```
