# modules/dns

The [external DNS deployment](../../docs/runbooks/cutover.md#external-dns) passes a null zone ID. Only the HTTPS health check is created by this module. The operator publishes DNS records separately.

## Route 53 record management

Records in the **existing** `sphincs.review` hosted zone. The zone is read with a data source in the root and is never managed here (ADR 5003).

- The production example explicitly sets `launch = true` and `site_hostnames = ["sphincs.review"]`. The root refuses the apex when launch is false.
- The first full apply creates the artifacts A/AAAA aliases and the apex A/AAAA alias (UPSERT over the existing apex A), a `www` CNAME to the site distribution (CloudFront redirects `www` to the apex), and at the apex a CAA record set and `_dmarc` `v=DMARC1; p=reject; adkim=s; rua=mailto:<dmarc_rua_email>;` (created without `allow_overwrite`, so an existing `_dmarc` fails the apply instead of being replaced).
- The module leaves MX, DKIM and SPF to the operator. Review the DMARC policy before launch.
- **CAA**: `0 issue "amazon.com"`, `0 issuewild ";"` and `0 iodef "mailto:<caa_iodef_email>"`. Certificates come only from ACM.
- **Health check**: Route 53 HTTPS check on `https://<canonical>/healthz`; the alarm is in `modules/observability`.

See [cutover and rollback](../../docs/runbooks/cutover.md).

Infrastructure requirements 03 §2.3 F cover DNS cutover and §2.3 G covers health checks.
