# Changelog

## [0.5.0](https://github.com/benhodgson87/premium-bonds-mcp/compare/v0.4.0...v0.5.0) (2026-12-06)


### Features

* add Premium Bonds draw calendar tools ([#20](https://github.com/benhodgson87/premium-bonds-mcp/issues/20)) ([cbe9675](https://github.com/benhodgson87/premium-bonds-mcp/commit/cbe9675ee18c1bad33a4595ffa6f1fe5aa485e3a))


### Bug Fixes

* include the December 2026 Premium Bonds draw ([#22](https://github.com/benhodgson87/premium-bonds-mcp/issues/22)) ([4930b87](https://github.com/benhodgson87/premium-bonds-mcp/commit/4930b87020a2dcf9c7e10ba0d9811de0173b7ec7))

## [0.4.0](https://github.com/benhodgson87/premium-bonds-mcp/compare/v0.3.1...v0.4.0) (2026-12-06)


### ⚠ BREAKING CHANGES

* All MCP tools require a holderNumbers array, including for one holder. The singular holderNumber argument and Premium-Bonds-Holder-Number header are removed. Prize and check details are returned under holders, with aggregate totals and lookup status at the top level.
* remove the redundant unclaimed prize flag ([#15](https://github.com/benhodgson87/premium-bonds-mcp/issues/15))

### Features

* identify MCP methods in request logs ([#16](https://github.com/benhodgson87/premium-bonds-mcp/issues/16)) ([188ae8a](https://github.com/benhodgson87/premium-bonds-mcp/commit/188ae8a5992ced54d73ff54b403b1ecb6fe38c5d))
* support multi-holder Premium Bonds lookups and partial results ([#19](https://github.com/benhodgson87/premium-bonds-mcp/issues/19)) ([a85442e](https://github.com/benhodgson87/premium-bonds-mcp/commit/a85442e31f72741155c7a77a80adbdcb18f4f6c2))


### Bug Fixes

* name the holder number header in the tool schema ([#18](https://github.com/benhodgson87/premium-bonds-mcp/issues/18)) ([f3bb204](https://github.com/benhodgson87/premium-bonds-mcp/commit/f3bb204f3d742bb7307d60d5a6616cca0cfb5e52))
* remove the redundant unclaimed prize flag ([#15](https://github.com/benhodgson87/premium-bonds-mcp/issues/15)) ([7814c16](https://github.com/benhodgson87/premium-bonds-mcp/commit/7814c169aa524ccf7768fe5d0d6a2adf1480ff02))

## [0.3.1](https://github.com/benhodgson87/premium-bonds-mcp/compare/v0.3.0...v0.3.1) (2026-12-06)


### Bug Fixes

* namespace Worker log events ([#13](https://github.com/benhodgson87/premium-bonds-mcp/issues/13)) ([8ac98a8](https://github.com/benhodgson87/premium-bonds-mcp/commit/8ac98a86ef13119d64322417a4fdf9d33a770156))

## [0.3.0](https://github.com/benhodgson87/premium-bonds-mcp/compare/v0.2.0...v0.3.0) (2026-12-05)


### ⚠ BREAKING CHANGES

* expose one tool per prize lookup ([#11](https://github.com/benhodgson87/premium-bonds-mcp/issues/11))

### Features

* add Winston logging ([#9](https://github.com/benhodgson87/premium-bonds-mcp/issues/9)) ([b14ccba](https://github.com/benhodgson87/premium-bonds-mcp/commit/b14ccba5dfd7d1fe6ae12cfacf03ea2eab599bd7))
* expose one tool per prize lookup ([#11](https://github.com/benhodgson87/premium-bonds-mcp/issues/11)) ([94d660c](https://github.com/benhodgson87/premium-bonds-mcp/commit/94d660c3f6e1338d8ce87334178344d5ffa335a4))
* publish Premium Bonds MCP documentation ([#7](https://github.com/benhodgson87/premium-bonds-mcp/issues/7)) ([4bf1a03](https://github.com/benhodgson87/premium-bonds-mcp/commit/4bf1a038eefb50ac3fc68d13f2216a8e9365ad9a))


### Bug Fixes

* identify the MCP in requests to NS&I ([#8](https://github.com/benhodgson87/premium-bonds-mcp/issues/8)) ([81834b6](https://github.com/benhodgson87/premium-bonds-mcp/commit/81834b617685c5c1466b34ab30cd8bb43708bc99))

## [0.2.0](https://github.com/benhodgson87/premium-bonds-mcp/compare/v0.1.0...v0.2.0) (2026-12-05)


### Features

* support a configured holder number ([#3](https://github.com/benhodgson87/premium-bonds-mcp/issues/3)) ([5703297](https://github.com/benhodgson87/premium-bonds-mcp/commit/570329794d5200cceca2853ce6c7cb1fc5acd80d))


### Bug Fixes

* keep unclaimed prizes separate from combined lookups ([#2](https://github.com/benhodgson87/premium-bonds-mcp/issues/2)) ([e04d6f3](https://github.com/benhodgson87/premium-bonds-mcp/commit/e04d6f34466562d85e33fc99aa21e948c43b21d8))
* upgrade the prize client and verify redirects in Workers ([#6](https://github.com/benhodgson87/premium-bonds-mcp/issues/6)) ([9ed395e](https://github.com/benhodgson87/premium-bonds-mcp/commit/9ed395ed0ff09c78d7de39004b912f3502e31178))

## [0.1.0](https://github.com/benhodgson87/premium-bonds-mcp/compare/v0.1.0...v0.1.0) (2026-12-05)


### Features

* add premium bonds prize checker MCP ([6a06565](https://github.com/benhodgson87/premium-bonds-mcp/commit/6a065655a0ae3dc3da9246839dd01eabdfb2df55))


### Miscellaneous Chores

* set the first release version ([ca91f9e](https://github.com/benhodgson87/premium-bonds-mcp/commit/ca91f9e67ffb7e4af0fa1d2e09bd6e3b1022b1db))


### Continuous Integration

* keep the MCP server version in sync with releases ([691eb6c](https://github.com/benhodgson87/premium-bonds-mcp/commit/691eb6c5e88b3892239c29cbde572afa75c1dac2))
