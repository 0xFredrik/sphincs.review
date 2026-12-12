# Switch the public domain to CloudFront

Use this checklist only for the full service. For static hosting follow the [Pages setup](../../../DEPLOY.md).

1. Export existing DNS records and their TTLs, including mail, verification TXT, CAA and DMARC. Check delegation and lower TTLs in advance if needed.
2. Verify staging over HTTPS and confirm ACM covers the public hostnames. Check that the login App accepts the production callback. Keep the existing site available during transition.
3. Review launch.tfvars.example against the working staging variables. Set launch true and put sphincs.review first. Inspect the saved plan for apex aliases, www, CAA and DMARC. Resolve conflicting DNS records explicitly. Preserve mail delivery and the GitHub verification TXT record.
4. After approval, apply the reviewed plan. Update SITE_ORIGIN and API_BASE in /etc/sphincs/api.env over SSM, restart the service, update the Actions site variables and rebuild. Verify the apex, www redirect, certificate, board, API version and mail.
5. For rollback, restore staging settings and review the plan with launch false. Restore the exact previous DNS records, application settings and publishing target. Verify both the previous site and mail before retiring any endpoint.
