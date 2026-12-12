> Optional import template for an existing SES setup. Replace the sample account 123456789012, names and destinations. Check existing records before making changes. Use `tofu init -backend-config="bucket=$STATE_BUCKET"` with your own bootstrap output.

# Runbook: inbound mail and the mail forwarder (`infra/envs/mail`)

This example assumes Amazon SES receives the domain’s mail and the operator has already configured the following resources.
- the apex `MX 10 inbound-smtp.us-east-1.amazonaws.com` and the Easy DKIM CNAMEs;
- receipt rule set `sphincs-review-inbound`;
- bucket `sphincs-review-mail-123456789012`;
- SNS topic `sphincs-review-mail-inbound`, with the owner's email subscription, which delivers raw SES JSON.

This runbook brings the rule set, bucket and topic under OpenTofu, in a separate root with its own state. It also
adds the **mail forwarder**, which re-sends each message as a normal, readable email from `forwarder@sphincs.review`
to the owner, with Reply-To set to the original sender.

Design: ADRs 5081 (DNS), 5082 (forwarder) and 5083 (root and imports). Nothing here touches the website, and
`envs/prod` never touches mail. **No Route 53 mail record is managed by OpenTofu.**

Run everything from the admin box, in an MFA-backed session for account 123456789012, region `us-east-1`. Use
`<owner address>` as a placeholder in notes and PRs; never commit the real address.

## 1. Read the current setup (read-only)

```sh
export AWS_REGION=us-east-1
BUCKET=sphincs-review-mail-123456789012
TOPIC=arn:aws:sns:us-east-1:123456789012:sphincs-review-mail-inbound

dig +short MX sphincs.review                    # expect: 10 inbound-smtp.us-east-1.amazonaws.com.
aws ses describe-active-receipt-rule-set        # expect: Metadata.Name = sphincs-review-inbound
aws s3api get-bucket-policy --bucket "$BUCKET" --query Policy --output text > /dev/shm/mail-bucket-policy.before.json
aws s3api get-bucket-encryption --bucket "$BUCKET"
aws sns list-subscriptions-by-topic --topic-arn "$TOPIC"
aws sesv2 get-email-identity --email-identity sphincs.review \
  --query '{sending:VerifiedForSendingStatus,dkim:DkimAttributes.Status}'   # expect: true, SUCCESS
aws sesv2 get-account --query '{production:ProductionAccessEnabled,sending:SendingEnabled}'
```

From `describe-active-receipt-rule-set`, write down these values for the rule:
- `Recipients`: empty, or `sphincs.review`, means every address. If it is a list, make sure it covers
  `ops+alerts@`, `ops+caa@` and `ops+dmarc@`.
- `ScanEnabled`: needed for the spam and virus verdicts.
- The S3 action's `BucketName`, `ObjectKeyPrefix`, `KmsKeyArn` and `TopicArn`. The forwarder reads the S3 location
  from the notification, so the S3 action must publish to `sphincs-review-mail-inbound`. If the topic is fed by a
  separate SNS action instead, the forwarder uses `ObjectKeyPrefix + messageId`.

Note the ARN of the owner's existing email subscription. It stays until step 7.

## 2. SES sandbox (owner)

`get-account` shows `production: false` while the account is in the SES sandbox. In the sandbox SES delivers only to
verified identities. Pick one of these:

- **Verify the owner's mailbox** (enough for the forwarder). SES sends a link to that mailbox, and the owner clicks
  it.
  ```sh
  aws sesv2 create-email-identity --email-identity '<owner address>'
  aws sesv2 get-email-identity --email-identity '<owner address>' --query VerifiedForSendingStatus   # expect: true
  ```
- **Request production access.** AWS reviews the request, usually within a day.
  ```sh
  aws sesv2 put-account-details --production-access-enabled --mail-type TRANSACTIONAL \
    --website-url https://sphincs.review --contact-language EN \
    --use-case-description "Forwarding inbound mail for sphincs.review to the site owner's own mailbox (one recipient, low volume). No marketing or bulk mail."
  ```

The forwarder's IAM policy names both `identity/sphincs.review` and `identity/<owner address>`, because in the sandbox
SES also authorizes the recipient identity.

## 3. Build and configure

```sh
bun install --frozen-lockfile
bun run package -- --lambdas-only            # writes dist/lambda/mail-forwarder.zip (and the others)
cd infra/envs/mail
cp mail.tfvars.example mail.tfvars           # gitignored
# Fill these in from step 1:
#   forward_to         <owner address> (outside sphincs.review; validation refuses the domain itself)
#   mail_object_prefix the S3 action's ObjectKeyPrefix ("" if none)
#   mail_kms_key_arn   the S3 action's KmsKeyArn ("" if none)
#   alarm_topic_arn    optional: arn:aws:sns:us-east-1:123456789012:sphincs-review-alerts (after envs/prod exists)
tofu init                                    # backend key mail/terraform.tfstate in the bootstrap state bucket
tofu plan -var-file=mail.tfvars -out mail.plan
```

### Expected plan

The summary should read `Plan: 5 to import, 7 to add, 0-3 to change, 0 to destroy`. It is 8 to add with
`alarm_topic_arn` set.

Imported:

| Address | Import ID | Allowed in-place change |
|---|---|---|
| `aws_ses_receipt_rule_set.inbound` | `sphincs-review-inbound` | none |
| `aws_ses_active_receipt_rule_set.inbound` | `sphincs-review-inbound` | none |
| `aws_s3_bucket.mail` | `sphincs-review-mail-123456789012` | `tags` (adds `project`) |
| `aws_s3_bucket_policy.mail` | `sphincs-review-mail-123456789012` | `policy` (see below) |
| `aws_sns_topic.inbound` | `arn:aws:sns:us-east-1:123456789012:sphincs-review-mail-inbound` | `tags` |

Created:
- `aws_s3_bucket_public_access_block.mail`;
- `aws_iam_role.forwarder` and `aws_iam_role_policy.forwarder`;
- `aws_cloudwatch_log_group.forwarder`;
- `aws_lambda_function.forwarder` and `aws_lambda_permission.sns`;
- `aws_sns_topic_subscription.forwarder`;
- `aws_cloudwatch_metric_alarm.forwarder_errors[0]`, only with `alarm_topic_arn` set.

**Stop if any resource shows replace (`-/+`) or destroy.** Also stop if the plan shows an `aws_route53_record`, or
changes the receipt rule set or the active rule set.

For the bucket policy, compare the planned policy with `/dev/shm/mail-bucket-policy.before.json`. The new policy must
still allow `ses.amazonaws.com` `s3:PutObject` on `<bucket>/<prefix>*`. Its conditions are
`aws:SourceAccount = 123456789012` and `aws:SourceArn` like
`arn:aws:ses:us-east-1:123456789012:receipt-rule-set/sphincs-review-inbound:receipt-rule/*`. It also adds a TLS-only
deny. If the old policy has another statement that is still needed, add it to `main.tf` in a PR before applying.

Paste the plan into the infra PR, and apply only after approval: `tofu apply mail.plan`.

## 4. Verify

1. Send a test message from an outside mailbox (not the owner's) to `ops+test@sphincs.review`. Give it a subject
   with a non-ASCII character and a small PDF attachment.
2. Within a minute, the owner receives:
   - **the forwarded copy.** It comes from `"<sender address> via sphincs.review" <forwarder@sphincs.review>`, with
     the original subject, body and attachment, and `Reply-To` set to the sender;
   - **the raw SES JSON** from the old subscription, which is still active.
3. Reply to the forwarded copy. The reply must go to the outside sender, not to `forwarder@`.
4. Check the headers of the forwarded copy:
   - `Authentication-Results` on the owner's side shows `dkim=pass header.d=sphincs.review` and `dmarc=pass`;
   - `X-Sphincs-Forwarded-From-Key` names the S3 object.
5. Check the logs:
   ```sh
   aws logs tail /aws/lambda/sphincs-review-mail-forwarder --since 15m   # expect: mail-forwarder.done outcome=forwarded
   ```
6. Optional: send a message over 10 MB. The owner gets a "[not forwarded: too large for SES] ..." notice with the
   `aws s3 cp s3://sphincs-review-mail-123456789012/<key> ./message.eml` command.

If nothing arrives:
- check `aws sns list-subscriptions-by-topic --topic-arn "$TOPIC"` (the lambda subscription is confirmed
  automatically);
- check the function's Errors metric;
- check `aws sesv2 get-account` for sandbox status and the verified recipient. `MessageRejected: Email address is not
  verified` means step 2 is not done.

## 5. Launch interplay

`envs/prod` with `launch = true` creates `_dmarc`:
`v=DMARC1; p=reject; adkim=s; rua=mailto:ops+dmarc@sphincs.review;`.

It does **not** touch the apex MX, the DKIM CNAMEs or `v=spf1 -all`. After the launch apply, check:
- `dig +short MX sphincs.review` still returns `10 inbound-smtp.us-east-1.amazonaws.com.`;
- a test message is still forwarded.

## 6. Day-2

- **New forwarder build.** Run `bun run package -- --lambdas-only`, then plan and apply this root. Only
  `aws_lambda_function.forwarder` should change.
- **Pause forwarding.** Run `aws sns unsubscribe --subscription-arn "$(tofu output -raw forwarder_subscription_arn)"`.
  Mail still lands in S3 and in the raw subscription. The next apply re-creates the subscription.
- **Read any message by hand.** Run `aws s3 cp s3://sphincs-review-mail-123456789012/<key> ./message.eml`.

## 7. Retire the raw SES JSON subscription (owner, when ready)

Retire it only after the forwarder has delivered correctly for a few days. Make sure a failure would still be seen:
`alarm_topic_arn` is set and the Errors alarm has been tested, or the alerts topic has a second subscriber outside
the domain.

```sh
aws sns list-subscriptions-by-topic --topic-arn "$TOPIC" \
  --query "Subscriptions[?Protocol=='email'].SubscriptionArn" --output text
aws sns unsubscribe --subscription-arn <that ARN>
```

Do this by hand. That subscription is not in OpenTofu state, and `aws_sns_topic.inbound` does not manage
subscriptions.
