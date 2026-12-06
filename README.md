# Premium Bonds MCP

Check your NS&I Premium Bonds prizes from an AI app that supports MCP. You can check this month’s draw, prizes from the last six months and unclaimed prizes. You’ll need your Premium Bonds holder’s number.

[Documentation](https://premium-bonds-mcp.hdgsn.dev/)

## Connect

Add a remote MCP server in your AI app with these settings.

| Setting        | Value                                     |
| -------------- | ----------------------------------------- |
| Server URL     | `https://premium-bonds-mcp.hdgsn.dev/mcp` |
| Transport      | Streamable HTTP                           |
| Authentication | None                                      |

Once connected, ask “Did I win anything in this month’s Premium Bonds draw?” Provide your holder’s number when prompted.

The server sends your holder’s number to NS&I for each check and does not store it. Your AI app may retain it in your conversation history.

## Tool reference

Each prize lookup tool requires a `holderNumbers` array with one to five distinct holder numbers. Use a one-item array for a single holder. Pass numbers as text to preserve leading zeroes. Duplicate entries are checked once, and results follow the order of first appearance.

| Tool                                                                                                | What it checks             |
| --------------------------------------------------------------------------------------------------- | -------------------------- |
| [`check_this_month`](https://premium-bonds-mcp.hdgsn.dev/tools/check-this-month/)                   | This month’s draw          |
| [`check_last_six_months`](https://premium-bonds-mcp.hdgsn.dev/tools/check-last-six-months/)         | Six-month prize history    |
| [`check_unclaimed_prizes`](https://premium-bonds-mcp.hdgsn.dev/tools/check-unclaimed-prizes/)       | Unclaimed prizes           |
| [`check_recent_prizes`](https://premium-bonds-mcp.hdgsn.dev/tools/check-recent-prizes/)             | Combined recent prizes     |
| [`get_draw_dates`](https://premium-bonds-mcp.hdgsn.dev/tools/get-draw-dates/)                       | Published draw dates       |
| [`get_next_draw_date`](https://premium-bonds-mcp.hdgsn.dev/tools/get-next-draw-date/)               | Next scheduled draw        |
| [`get_most_recent_draw_date`](https://premium-bonds-mcp.hdgsn.dev/tools/get-most-recent-draw-date/) | Most recent scheduled draw |

Amounts are returned in pence, so `2500` means £25. Read `lookupStatus` before reporting the total. A total from a `partial` result may be incomplete, even if it is zero. A `failed` result has a null total. See the [lookup result reference](https://premium-bonds-mcp.hdgsn.dev/tools/#lookup-results).

The three draw calendar tools require no input. The calendar currently covers December 2026 to December 2027. Add future years in `src/draw-schedule.ts` as NS&I publishes them.

## Development

Use Node.js 22.12 or later.

```sh
npm install
npm run dev
```

The documentation is served at `http://localhost:8787/` and the MCP endpoint at `http://localhost:8787/mcp`. Run `npm run docs:dev` to work on the documentation with Astro’s live reload.

```sh
npm run format:check
npm run lint
npm run check
npm test
```

Run `npm run format` to apply formatting.

## Logging

The Worker emits structured JSON with a stable `event` and a readable `message`. `premium_bonds.mcp.request.completed` records the MCP method, known tool name when present, request timing and HTTP status. `premium_bonds.prize_lookup.completed` records the tool name, distinct holder count, successful and failed check counts, lookup duration and outcome. Each request gets a generated correlation ID. Logs omit request headers and bodies, holder and bond numbers, prize results and raw upstream errors. Cloudflare invocation logs are disabled.

## Deployment

Release Please opens a release pull request with the next version and changelog. Merging that pull request creates a version tag and GitHub release. The deployment workflow checks out the tag, deploys the Worker and static documentation, and verifies the live site and MCP endpoint.

Use Conventional Commits for pull request titles. GitHub Actions checks each title. Release Please uses the Actions Bot GitHub App to create release pull requests and publish releases. Install the app on this repository with write access to contents, pull requests and issues, and add its `APP_ID` and `APP_PRIVATE_KEY` as repository Actions secrets.

Set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` as repository Actions secrets. The token needs permission to deploy the Worker and configure its custom domain.
