# Deploy sphincs.review

Use the existing public fork [0xFredrik/sphincs.review](https://github.com/0xFredrik/sphincs.review). The site builds from the files at the tip of main. Do not use Sync fork for routine updates. A sync can merge unrelated changes back into this project.

## Recommended first launch on GitHub Pages

1. **Verify the domain.** In [personal Pages settings](https://github.com/settings/pages), add `sphincs.review` and use GitHub's exact TXT challenge at your DNS provider. Keep the TXT record. [Domain verification guide](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages).
2. **Enable Actions on the fork.** Open [Actions](https://github.com/0xFredrik/sphincs.review/actions) and enable workflows if prompted. In [Actions settings](https://github.com/0xFredrik/sphincs.review/settings/actions), allow the pinned GitHub, Bun and OpenTofu actions. Leave the default token read-only. No personal token, cloud account, App or repository secret is needed.
3. **Put the migration on main.** From this checkout confirm `git remote get-url origin` points to your fork, then run `git push origin main`. If main is protected, use a branch and select **0xFredrik/sphincs.review** as the pull request base. Check that [ci](https://github.com/0xFredrik/sphincs.review/actions/workflows/ci.yml) and [site](https://github.com/0xFredrik/sphincs.review/actions/workflows/site.yml) pass before publishing. Without a target, site only builds. Enabling Actions after a push does not replay that push.
4. **Configure Pages.** Open [Settings → Pages](https://github.com/0xFredrik/sphincs.review/settings/pages). Under Build and deployment choose **GitHub Actions**. Enter `sphincs.review` under Custom domain and save it before pointing DNS at Pages. If GitHub requires an initial deployment to expose the domain field, run step 5 first. The site uses root-relative paths and needs the custom domain for proper navigation. A project URL under `/sphincs.review/` is insufficient.
5. **Select the publisher.** Under [Settings → Secrets and variables → Actions → Variables](https://github.com/0xFredrik/sphincs.review/settings/variables/actions) create a **repository variable** named `SITE_TARGET` with value `pages`. Variable changes alone do not trigger builds. Select [site → Run workflow → main](https://github.com/0xFredrik/sphincs.review/actions/workflows/site.yml). Check the build and pages jobs. Future pushes to main publish automatically.
6. **Point DNS at Pages.** Replace conflicting web records at the apex and www. Preserve unrelated TXT, MX, DKIM and other mail records. Leave out wildcard records and remove stale AAAA records if using IPv4 only. [GitHub's current DNS instructions](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site) give the optional IPv6 addresses.

   | Type | Host | Value |
   | --- | --- | --- |
   | A | @ | 185.199.108.153 |
   | A | @ | 185.199.109.153 |
   | A | @ | 185.199.110.153 |
   | A | @ | 185.199.111.153 |
   | CNAME | www | 0xfredrik.github.io |

7. **Verify the launch.** Check `dig +short sphincs.review A` and `dig +short www.sphincs.review CNAME`. Enable **Enforce HTTPS** in Pages once GitHub has issued the certificate. Check the [homepage](https://sphincs.review/), [board](https://sphincs.review/board/), [pins](https://sphincs.review/baseline/) and [protocol](https://sphincs.review/protocol.txt). The initial board has 20 tasks. The findings list starts empty. Sign-in and task leasing should show as offline.

Pages uses a [custom workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages). The repository settings hold the custom domain. No gh-pages branch or CNAME file is required. To pause future publishes clear SITE_TARGET. To roll back, revert the affected site change on main and run site again. Keep the domain associated with an active site while DNS points there.

## CI and repository settings

[ci.yml](.github/workflows/ci.yml) runs lint, type checks, validation, unit tests, the site build and Chromium checks. Its infra job checks OpenTofu without AWS credentials. Pull requests and pushes to main or build/** run the full suite. The ci-merge-group job requires a merge queue event. Site publishes independently of CI, so use main protection with the **check** and **infra** checks after the first successful run. Avoid requiring a bot, queue or a second reviewer you haven't configured.

Enable Issues and Discussions in [General](https://github.com/0xFredrik/sphincs.review/settings) if you want to use the linked forms and questions category. Configure private vulnerability reporting for platform issues. GitHub App checks, webhooks, account settings, review records, deployment keys and workflow runs do not come from the parent repository.

## Full service with AWS

GitHub Pages serves static files. GitHub login, task assignment, MCP, dynamic data and automated review checks require the backend. The two workflows alone cannot run these services.

1. Review the [infrastructure guide](infra/README.md) and [GitHub App templates](.github/apps/README.md). The AWS design expects an existing Route 53 public hosted zone, an isolated account, monitored email, an API host, Lambda functions and secrets. Review resources and budget alerts before any apply. A personal fork has no organization teams. Keep `enable_github = false` and check supported App permissions and branch rules by hand. The organization-based rulesets and merge queue require separate setup on a supported account. Do not enable automated merging until the necessary checks are enforced.
2. Stage on `staging.sphincs.review` first. Prepare the backend package, register your own login and bot Apps and configure credentials through AWS. Use a fresh database and your own signing keys. Review conflict and implementer rosters and quorum before admitting participants. Follow [protocol setup](protocol/README.md). Test sign-in, read-only API responses and a restore before going live.
3. Set `SITE_ORIGIN=https://staging.sphincs.review` and optionally `API_SNAPSHOT_URL` to your public HTTPS snapshot. `CONTENT_REPO` and `PLATFORM_REPO` default to this fork. Set `SITE_TARGET=aws` and run site on main. This switches off Pages publishing and builds the live interface. The publish job creates an attested `site-current` prerelease. If tag protection blocks creation, the maintainer must create the prerelease once at main. The AWS site-deployer verifies and syncs the release to S3. GitHub Actions never applies infrastructure.
4. If the optional merge group verifier is enabled, set `review_ci_workflow_id` from `gh api repos/0xFredrik/sphincs.review/actions/workflows/ci.yml --jq .id`. The repository ID and reviewed workflow blob are pinned in [the verifier](infra/lambdas/hygiene/merge-group-ci.ts). Review and refresh the blob alongside edits to ci.yml.
5. Follow the [DNS cutover checklist](infra/docs/runbooks/cutover.md). Set SITE_ORIGIN back to `https://sphincs.review`, update callback URLs, rebuild and verify the site and API together. Retire Pages only after the DNS transition.

Keep credentials out of Git, workflow logs, fixtures and public snapshots.
