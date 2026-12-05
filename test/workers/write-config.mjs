import { writeFileSync } from "node:fs";
import ts from "typescript";

const { config, error } = ts.readConfigFile("wrangler.jsonc", ts.sys.readFile);
if (error) {
  throw new Error(ts.flattenDiagnosticMessageText(error.messageText, "\n"));
}

const compatibilityDate = JSON.stringify(config.compatibility_date);
const flags = JSON.stringify(config.compatibility_flags ?? []);

writeFileSync(
  ".wrangler/worker-tests/config.capnp",
  `using Workerd = import "/workerd/workerd.capnp";

const config :Workerd.Config = (
  services = [
    (name = "mcp", worker = (
      modules = [
        (name = "worker.mjs", esModule = embed "../../test/workers/worker.mjs"),
        (name = "index.js", esModule = embed "index.js")
      ],
      compatibilityDate = ${compatibilityDate},
      compatibilityFlags = ${flags},
      globalOutbound = "upstream"
    )),
    (name = "upstream", worker = (
      modules = [(name = "upstream.mjs", esModule = embed "../../test/workers/upstream.mjs")],
      compatibilityDate = ${compatibilityDate}
    ))
  ]
);
`,
);
