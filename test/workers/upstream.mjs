let redirectTargetRequests = 0;

export default {
  async fetch(request) {
    const { hostname, pathname } = new URL(request.url);
    if (pathname === "/redirect-count") {
      return Response.json(redirectTargetRequests);
    }

    if (
      hostname === "www.nsandi.com" &&
      !/^premium-bonds-mcp\/\d+\.\d+\.\d+ \(\+https:\/\/premium-bonds-mcp\.hdgsn\.dev\/\)$/.test(
        request.headers.get("User-Agent") ?? "",
      )
    ) {
      return new Response("Missing MCP User-Agent", { status: 400 });
    }

    const form = await request.formData();
    const holderNumber = form.get("field_premium_bond_number");
    if (hostname === "www.nsandi.com" && holderNumber === "synthetic-redirect") {
      return Response.redirect("https://fixture.invalid/target", 307);
    }
    if (hostname === "fixture.invalid" && pathname === "/target") {
      redirectTargetRequests += 1;
    }

    return Response.json({
      status: "no_win",
      holder_number: holderNumber,
      header: "",
      tagline: "",
      history: [],
    });
  },
};
