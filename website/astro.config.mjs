import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://premium-bonds-mcp.hdgsn.dev",
  integrations: [
    starlight({
      title: "Premium Bonds MCP",
      description: "Check NS&I Premium Bonds prizes using an AI assistant.",
      customCss: ["./src/styles/theme.css"],
      sidebar: [
        { label: "Overview", link: "/" },
        {
          label: "Tools",
          items: [
            { label: "Tool overview", slug: "tools" },
            { slug: "tools/check-this-month" },
            { slug: "tools/check-last-six-months" },
            { slug: "tools/check-unclaimed-prizes" },
            { slug: "tools/check-recent-prizes" },
            { slug: "tools/get-draw-dates" },
            { slug: "tools/get-next-draw-date" },
            { slug: "tools/get-most-recent-draw-date" },
          ],
        },
      ],
    }),
  ],
});
