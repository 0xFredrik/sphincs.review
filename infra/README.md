# AWS deployment

Start with the [launch guide](../DEPLOY.md). This guide covers the Task API and automated review infrastructure. Treat all variables and runbooks as templates for a fresh environment. No existing AWS resources, mailboxes, keys, Apps or team memberships are assumed.

Use OpenTofu 1.13.11. The providers are pinned in the three roots and their lock files. CI has no AWS credentials. An operator runs plans and applies in a dedicated MFA session. Review the costs of always-on hosts, logging, backups, runner quotas and optional services before applying. Budget alerts do not cap total spending.

## What runs where

| Where | What | Code |
|---|---|---|
| Admin box (default VPC, existing) | `tofu plan` and `apply` by hand. **No project workloads** (C4) | — |
| Main VPC `10.42.0.0/16`, public subnet | Egress proxy `t4g.nano` (squid, per-source allow-lists). The only internet path for private hosts; there is no NAT gateway | `modules/egress-proxy` |
| Main VPC, private API subnet | API host `t4g.medium`, **no public IP, no public ingress**. CloudFront reaches it through a VPC origin over HTTP on port 8080. S3/DynamoDB through gateway endpoints, everything else through the proxy | `modules/web-host` |
| Main VPC, private orchestrator subnet | Orchestrator Lambda (`enable_orchestrator`), egress only through the proxy | `modules/orchestrator` |
| Outside the VPC | `auto-reviewer` Lambda (`enable_auto_reviewer`): Bedrock profile only, HMAC secret only, API host invoke grant, ALERT alarms | `modules/auto-reviewer` |
| Runner VPC `10.43.0.0/16` (no IGW, NAT or peering; S3 endpoint and DNS Firewall only) | One job VM per job and one checker VM per verdict (`enable_runner_fleet`) | `modules/network`, `modules/runner-fleet` |
| Lambdas outside the VPC | webhook-ingest, hygiene, merge-queue, reconciler, sweeper, brokers (one per caller), site-deployer; with the fleet: dispatcher, result-collector, reaper | `modules/github-app-broker`, `modules/web-host`, `modules/runner-fleet` |
| CloudFront + ACM + S3 | Site distribution for `site_hostnames` (+ apex and `www` at launch) and the artifacts distribution. Certificates only from ACM; CAA allows only `amazon.com` | `modules/web-host`, `modules/dns` |
| Account-wide (phase 0) | State bucket, CloudTrail (compliance Object Lock), the $3,000/month account budget (alerts only, at $500/$1,000/$2,000/$3,000; ADR 5080), EBS/IMDS defaults, GuardDuty, IAM Access Analyzer, phase-1 admin-box policy | `bootstrap/` |
| Account-wide | Alarms, SNS, Bedrock budget (`llm_monthly_cap_usd`, alerts only), control-plane change alerts | `modules/observability` |
| SES inbound mail (own state `mail/terraform.tfstate`) | The operator-created receipt rule set, mail bucket and inbound topic (imported), and the `mail-forwarder` Lambda, which re-sends each message to the owner as readable mail. No Route 53 mail record is managed anywhere | `envs/mail`, runbook `docs/runbooks/mail.md` |
| GitHub (`enable_github`, by hand) | Rulesets M/B1/B2/T1 and labels, applied with the offline admin App | `modules/github` |

## Prepare production

1. Use us-east-1, MFA access, access to the authoritative DNS for sphincs.review and monitored alert addresses. Back up DNS records. Review [DNS changes and rollback](docs/runbooks/cutover.md) before the first full apply. The mail stack is optional and assumes an existing SES setup.
2. For a **shared account**, follow [shared bootstrap](bootstrap/README.md#shared-account) instead of the commands below. Shared mode omits the account-wide controls in the table. Use the same `shared_account` value in both roots. Keep private variable files in the ignored `.sphincs-local/` directory and pass their absolute paths with `-var-file`.

   For a **dedicated account** only, run the following from the repository root. Inspect every plan. This changes security defaults and creates resources with retention policies.

   ```sh
   export TF_VAR_shared_account=false
   export AWS_DEFAULT_REGION=us-east-1
   export TF_VAR_alert_email="replace-with-a-monitored-address"
   export TF_VAR_account_id="$(aws sts get-caller-identity --query Account --output text)"
   tofu -chdir=infra/bootstrap init -lockfile=readonly
   tofu -chdir=infra/bootstrap plan -out=bootstrap.plan
   # Only after reviewing the plan
   tofu -chdir=infra/bootstrap apply bootstrap.plan
   export STATE_BUCKET="$(tofu -chdir=infra/bootstrap output -raw state_bucket)"
   ```

   Copy bootstrap/backend_override.tf.example to bootstrap/backend_override.tf under infra, substitute the actual state bucket and migrate bootstrap state with `tofu -chdir=infra/bootstrap init -migrate-state -lockfile=readonly`.
3. Review [the App registrations](../.github/apps/README.md). Keep the bot webhook inactive. Confirm the login callback URL, device flow and installation scope. The optional GitHub module assumes team and queue support. Leave enable_github, enable_runner_fleet, enable_orchestrator and enable_auto_reviewer false on first boot.
4. Build [the API host release and Lambda packages](host/README.md). Use your existing production variables if prepared. Otherwise copy the example and set shared_account to match bootstrap. Confirm the login client ID and both automation Apps' registration and installation IDs. Fill the AWS account, monitored email, release version and SHA-256. Keep launch true in this file. With external DNS, follow [certificate validation and DNS cutover](docs/runbooks/cutover.md#external-dns) before and after the full apply. Route 53 management changes DNS during the full apply.

   ```sh
   bun run package -- --version 1.0.0 --download-litestream
   mkdir -p -m 700 .sphincs-local
   export PROD_VARS="$PWD/.sphincs-local/production.tfvars"
   test -f "$PROD_VARS" || cp infra/envs/prod/launch.tfvars.example "$PROD_VARS"
   # Edit production.tfvars before planning
   export STATE_KMS_KEY="$(tofu -chdir=infra/bootstrap output -raw state_kms_key_arn)"
   tofu -chdir=infra/envs/prod init -lockfile=readonly -backend-config="bucket=$STATE_BUCKET" -backend-config="kms_key_id=$STATE_KMS_KEY"
   # For Cloudflare DNS, request and validate the certificate before the full deployment.
   tofu -chdir=infra/envs/prod plan -var-file="$PROD_VARS" \
     -target=module.web_host.aws_s3_bucket.artifacts \
     -target=module.web_host.aws_secretsmanager_secret.host \
     -target=module.github_app_broker.aws_secretsmanager_secret.internal_hmac \
     -target=module.github_app_broker.aws_secretsmanager_secret.webhook -out=bucket.plan
   ```

5. After review, apply the initial plan and upload the release. The API host needs the package and secrets on first boot. Fill the five containers in Secrets Manager before the full apply. Store raw strings with no trailing newline, JSON wrapper or quotes. Never put secrets into Git, tfvars, command arguments or Actions.

   | Secret under sphincs-review/ | Value |
   | --- | --- |
   | api-host/github-client-secret | Login App client secret |
   | github-webhook-secret | High-entropy secret matching the inactive bot webhook |
   | api-host/address-hash-key, api-host/bot-request-key, internal-hmac | Three independent random values, each 32 bytes encoded as hex |

   ```sh
   tofu -chdir=infra/envs/prod apply bucket.plan
   aws s3 cp dist/api-host/api-host-1.0.0.tar.gz "s3://sphincs-review-artifacts-$TF_VAR_account_id/releases/api-host/1.0.0.tar.gz"
   # Fill and verify the five containers before continuing.
   tofu -chdir=infra/envs/prod plan -var-file="$PROD_VARS" -out=prod.plan
   # Inspect apex, www, artifacts, certificate validation, CAA and DMARC before applying.
   tofu -chdir=infra/envs/prod apply prod.plan
   ```

6. Look up CloudFront-VPCOrigins-Service-SG in the main VPC after creation and configure vpc_origin_service_sg_id in production.tfvars. Replan, review and apply. Match `tofu -chdir=infra/envs/prod output app_key_ids` to the [App key import steps](docs/runbooks/key-rotation.md) for bot-1 and orchestrator-1. Confirm the alarm subscriptions. Test the broker. Set the bot webhook URL from the [App guide](../.github/apps/README.md) and activate it. Check the ping and delivery logs.
7. For existing instances, changes to cloud-init do not refresh the running environment. After changing host settings, use `tofu -chdir=infra/envs/prod output -raw api_env` to refresh /etc/sphincs/api.env over SSM (root:sphincs, 0640). Preserve any intentional operator overrides. Run `sudo systemctl restart sphincs-api` and check its journal, /healthz and /api/v1/status.
8. Return to [publication and automation](../DEPLOY.md#4-publish-from-actions-and-enable-review-automation). Keep the same state bucket and key for all updates. Save the previous settings and release for rollback.
