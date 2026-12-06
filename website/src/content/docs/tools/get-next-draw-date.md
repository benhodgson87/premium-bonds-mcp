---
title: get_next_draw_date
description: Get the first scheduled draw after today using the London date.
---

Get the first scheduled draw after today using the London date. The [full calendar](/tools/get-draw-dates/) shows which dates are available.

## Tool input

No arguments are required.

## Reading the result

The response contains a `draw` with a `drawMonth` in `YYYY-MM` format and a `drawDate` in `YYYY-MM-DD` format. It returns `{"draw": null}` if there is no later draw in the published calendar.

## Example response

```json
{
  "draw": {
    "drawMonth": "2027-08",
    "drawDate": "2027-08-02"
  }
}
```
