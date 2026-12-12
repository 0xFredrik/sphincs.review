# GitHub Apps for the optional Task API

[GitHub App manifests](https://docs.github.com/en/apps/sharing-github-apps/registering-a-github-app-from-a-manifest) are templates for an operator. See [deployment](../../DEPLOY.md) first. Pages and CI need no Apps. Review organization-level permissions and merge queue support before using the bot on a personal account.

| File | App | Permissions | Webhook | User sign-in |
|---|---|---|---|---|
| `sphincs-review-login.json` | App 0, sign-in only | none | none | yes: callback `https://<host>/auth/github/callback` |
| `sphincs-review-bot.json` | App 1, main automation | metadata R; contents, checks, pull requests, issues, discussions R&W; actions R; merge queues R; org members R | yes (shipped **inactive** with a placeholder URL) | **no** |
| `sphincs-review-orchestrator.json` | App 2, meta-orchestrator | metadata R; contents, pull requests, issues, discussions R&W | none | no |

Each webhook event needs a permission: GitHub refuses a manifest whose `default_events` include an event that no
listed permission covers. The bot's `merge_group` event needs **Merge queues: Read** (manifest key
`merge_queues`; ADR 5090). `scripts/test/workflows.test.ts` holds the event → permission map and fails on any
uncovered event.

No App gets Administration, Workflows, Secrets or Environments. The optional `sphincs-review-admin` App (App 3)
has no manifest here: its key stays offline and it is created by hand only if the owner wants it.

## Placeholders

| Placeholder | Value |
|---|---|
| `SITE_HOST` | `staging.sphincs.review` for the first test deploy. At launch, add `https://sphincs.review/auth/github/callback` (and `www` if it serves sign-in) to the login App's callback URLs in its settings page; a manifest only seeds the first values |
| bot `hook_attributes` | Shipped as `{"url": "https://example.invalid/", "active": false}`: the `webhook-ingest` function URL does not exist until the first apply. Set the real URL and activate the webhook later. The URL comes from `aws lambda get-function-url-config --function-name sphincs-review-webhook-ingest --query FunctionUrl --output text`; it is not a tofu output and never goes into the repo |
| `redirect_url` | Where GitHub sends the one-time `code` after you create the App. `http://127.0.0.1:8765/app-created` needs no server: the browser shows a connection error and you copy `code=` from the address bar. Do **not** point it at a public host, because the code can be exchanged for the App's private key and secrets. |

## Setup

Replace SITE_HOST with the service hostname. Register only the Apps you intend to run. Enable device flow for login. Keep the bot webhook inactive until its URL and secret are configured. Restrict installations to the review repository. Store credentials in the appropriate secret containers and import the bot key through the [key rotation procedure](../../infra/docs/runbooks/key-rotation.md). Keep secrets out of Git and Actions.
