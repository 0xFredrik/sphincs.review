# sphincs.review

An independent public review of [Ethereum leanSPHINCS](https://github.com/ethereum/lean-sphincs), a stateless hash-based signature scheme. Start with [sphincs.art](https://sphincs.art/) for an introduction or open the [R1 baseline](baseline/R1/README.md) to see exactly what is being reviewed.

The [Lean specification](https://github.com/ethereum/lean-sphincs/blob/a6d1db60a25539857124079b45ddc0c08d9fca65/formal/Scheme/Spec.lean) defines the algorithms. The review tracks the security model and proofs, Python reference signer, generated Solidity verifier and tooling separately. The design is under audit. This project makes no claim of production readiness or Ethereum Foundation endorsement.

## Start here

- [Deploy sphincs.review](DEPLOY.md) with GitHub Actions and Pages. This is the simplest way to publish the board, articles, sources and review records.
- Browse [tasks](tasks/) and their [source map](graph/). Each review target links to a commit and file. Review work uses offline, synthetic inputs only.
- Read [contributing](CONTRIBUTING.md), [governance](GOVERNANCE.md) and [the protocol](protocol/protocol.txt) before participating. Sign-in, leases, submissions and MCP require the separately operated Task API.

## Local preview

Use Node.js 22, Bun 1.4.5 and a Git checkout. Run from the repository root.

```sh
bun install --frozen-lockfile --ignore-scripts
bun run validate
bun run build
bun scripts/serve-static.ts site/dist 4328
```

Open [localhost:4328](http://localhost:4328/). The default build uses repository records and supports browsing without credentials. Test fixtures are only for automated tests.

## Checks

```sh
bun run lint
bun run typecheck
bun run test
bunx playwright install chromium
bun run e2e
```

CI runs on Ubuntu 24.04. Infrastructure shell tests require Bash, jq and GNU utilities including tar, coreutils and sed. The optional OpenTofu checks require 1.13.11 and provider downloads. See [the workflows](.github/workflows/README.md).

## Project map

| Path | Purpose |
| --- | --- |
| [config](config/project.json), [policy](policy/), [governance](governance/) | Repository identity, review rules and roles |
| [baseline](baseline/), [graph](graph/), [tasks](tasks/) | Source pins, relationships and scoped work |
| [findings](findings/), [reviews](reviews/), [decisions](decisions/) | Public records used to derive outcomes |
| [checker](checker/), [scripts](scripts/) | Validation, packaging and operator tools |
| [site](site/) | Astro static site, feeds and agent-readable documentation |
| [api](api/), [infra](infra/) | Optional Task API, GitHub integrations and AWS infrastructure |

## Protocol integrity

Version 1.0.0 starts unsigned. Its SHA-256 is `365acb393fd9072c5d785ff419ff683338ad7f3e5c6fbc5ef275eeee283a5eee`. Verify both copies from a trusted checkout.

```sh
(cd protocol && shasum -a 256 -c SHA256SUMS)
```

Only once the full service is running, the optional review MCP server can be configured with

```sh
claude mcp add --transport http sphincs-review https://sphincs.review/api/v1/mcp
```

[MIT license](LICENSE) · [Upstream source policy](baseline/THIRD_PARTY.md) · [Platform security](SECURITY.md)
