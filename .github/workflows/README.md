# GitHub Actions

See [deployment](../../DEPLOY.md) for fork setup. The read-only CI runs the full suite on pull requests and pushes to main or build/**. Merge groups run a shorter suite. The infra job checks formatting and validates the AWS modules without cloud credentials.

The site workflow validates and builds on pushes to main and manual runs on main. Only the two deployment jobs request write access. They run only in 0xFredrik/sphincs.review. Set the repository variable SITE_TARGET to pages for the static site or aws for the attested release. Leave it unset for build only.

## Reviewed action pins

| Action | Version | Commit |
|---|---|---|
| actions/checkout | v7.0.1 | `3d3c42e5aac5ba805825da76410c181273ba90b1` |
| actions/setup-node | v7.2.0 | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` |
| actions/upload-artifact | v7.0.2 | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` |
| actions/download-artifact | v8.0.2 | `9000827ccba6bdab643e8b6fd33ac0654aef8333` |
| actions/attest-build-provenance | v4.2.2 | `4d101475d8b20a2381f78447822ac1eab6504dd8` |
| oven-sh/setup-bun | v2.2.0 | `0c5077e51419868618aeaa5fe8019c62421857d6` |
| opentofu/setup-opentofu | v2.0.2 | `a1320f892987e89d278cc92dc5adc984fb93aca4` |
| actions/deploy-pages | v5.0.1 | `368f82528645a54fb793d4d04e342629a3f51346` |

## The `site-current` release

`site-publish` keeps one release, `site-current`, with three assets:

- `site.tgz`: the built site.
- `site.tgz.sigstore.json`: the Sigstore bundle of the build-provenance attestation.
- `site-current.json`: `{"sha": "<commit>", "run_id": <run>, "digest": "sha256:<hex of site.tgz>"}`.

The `site-deployer` Lambda (`infra/lambdas/site-deployer/`) verifies the bundle before it syncs the site to S3.

The publisher only advances the pointer to a newer commit or a new build at the same commit. It never moves the tag. See [deployment](../../DEPLOY.md) before enabling this path.
