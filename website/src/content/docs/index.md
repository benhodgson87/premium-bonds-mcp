---
title: Check your Premium Bonds prizes
description: Look up NS&I Premium Bonds winnings from an AI assistant that supports MCP.
template: splash
hero:
  tagline: Check this month’s draw, look back over six months, or see prizes NS&I lists as unclaimed.
  actions:
    - text: Explore the tools
      link: /tools/
      icon: right-arrow
---

Premium Bonds MCP is an unofficial, read-only service that lets an assistant check NS&I prize results using your Premium Bonds holder’s number.

## What you can ask

- [“Did I win anything in this month’s draw?”](/tools/check-this-month/)
- [“How much did I win over the last six months?”](/tools/check-last-six-months/)
- [“Does NS&I list any unclaimed prizes for me?”](/tools/check-unclaimed-prizes/)
- [“When is the next Premium Bonds draw?”](/tools/get-next-draw-date/)
- [“When was the most recent draw?”](/tools/get-most-recent-draw-date/)

## Service endpoint

`https://premium-bonds-mcp.hdgsn.dev/mcp`

The endpoint uses Streamable HTTP and requires no sign-in. The service sends your holder’s number to NS&I for each lookup and does not store it.
