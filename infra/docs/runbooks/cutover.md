# Production DNS and rollback

Export existing records, TTLs and delegation before provisioning. Verify registrar delegation and DNSSEC. Preserve mail and verification records. Select the DNS mode before the first deployment. Switching off Route 53 management after it has created records can delete them.

## External DNS

The launch example keeps Cloudflare authoritative with `manage_route53_records = false`. OpenTofu still provisions the Route 53 health check, which works with external DNS. Leave the existing nameservers in place. Check that existing CAA policies allow Amazon certificate issuance.

1. With the production backend initialized and the launch settings in `.sphincs-local/production.tfvars`, request just the certificate in us-east-1. Confirm that the single proposed addition covers the apex, www and artifacts.

   ```sh
   tofu -chdir=infra/envs/prod apply -var-file="$PWD/.sphincs-local/production.tfvars" -target=module.web_host.aws_acm_certificate.edge
   tofu -chdir=infra/envs/prod output -json external_dns_validation
   ```

2. Add the [ACM validation records](https://docs.aws.amazon.com/acm/latest/userguide/dns-validation.html) in Cloudflare. Use DNS only and [disable flattening on validation CNAMEs](https://developers.cloudflare.com/dns/manage-dns-records/troubleshooting/cname-domain-verification/). Avoid repeating the zone suffix. Keep these records for automatic renewal. Wait for ACM to report Issued.
3. Complete the [production steps](../../README.md#prepare-production). The full deployment waits for ACM validation and creates both CloudFront distributions. Review the full plan before applying. No hosted zone, CAA, DMARC or other public DNS records are managed in this mode.
4. Read `tofu -chdir=infra/envs/prod output -json external_dns_targets`. Add DNS-only CNAMEs for the apex and www pointing at the site distribution, and artifacts pointing at the artifacts distribution. Keep [apex flattening](https://developers.cloudflare.com/dns/cname-flattening/) enabled. Verify HTTPS, /healthz, /api/v1/status, www redirect and login before [publication](../../../DEPLOY.md#4-publish-from-actions-and-enable-review-automation). For rollback, pause publication and restore the saved web records in Cloudflare. Retain the validation CNAMEs while ACM is in use.

## Route 53 DNS

1. Set `manage_route53_records = true` only if an existing public Route 53 zone is authoritative for the domain.
2. Use [the production configuration](../../envs/prod/launch.tfvars.example) with sphincs.review as the only site hostname and launch explicitly true. CloudFront also redirects www. The artifacts hostname is separate for untrusted logs. Confirm the login App accepts https://sphincs.review/auth/github/callback.
3. Review the saved plan before applying. Apex A/AAAA, CAA and www can overwrite previous records. Check artifacts and certificate validation records and review the new DMARC reject policy against your mail configuration. An existing DMARC record requires explicit reconciliation.
4. The first full apply exposes the API. Check ACM, HTTPS, /healthz, /api/v1/status and mail. Keep SITE_TARGET unset until the API reports the signed protocol. Follow [publication and verification](../../../DEPLOY.md#4-publish-from-actions-and-enable-review-automation). Verify the apex, www redirect, login and board.
5. For rollback, clear SITE_TARGET, pause active work and disable webhook delivery if needed. Restore the last working release or restore the saved DNS records and reconcile the infrastructure state before another apply. Preserve the database and backups. Verify mail and DNS before retiring endpoints.
