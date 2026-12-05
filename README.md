# Premium Bonds MCP

A stateless Cloudflare Worker exposing the TypeScript premium-bonds-client to MCP agents. Connect using Streamable HTTP at https://premium-bonds-mcp.hdgsn.dev/mcp and select no authentication.

Call check_prizes with holderNumber as a string and an optional period. Choose this_month (default), last_six_months, unclaimed or all. Amounts are integer pence. The combined lookup deduplicates prizes and reports each upstream check separately, so inspect checks before reporting a complete total.

The Worker passes the supplied number to NS&I for that call. It has no database, account registration or application-level request logging.

## Development

Use Node 22 or later. Run npm install, npm run check and npm test. Start the local Worker with npm run dev and connect to http://localhost:8787/mcp.

## Deployment

The GitHub Actions workflow checks pull requests and deploys main with Wrangler. Add CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN as repository Actions secrets. The deployment identity needs access to deploy Workers and provision the configured custom domain on hdgsn.dev. Alternatively, use an authorised local Wrangler session and run npm run deploy.

After deployment, initialise an MCP client and list tools. These checks require no holder number and make no calls to NS&I.
