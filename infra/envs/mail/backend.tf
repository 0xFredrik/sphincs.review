terraform {
  # Backends can't use variables; the bucket must equal infra/bootstrap state_bucket_name. Own state key: a mail
  # apply can never plan a change to the website (envs/prod), and a prod apply never touches mail (ADR 5083).
  backend "s3" {
    # Supply the bootstrap bucket through -backend-config=bucket=... at init.
    key          = "mail/terraform.tfstate"
    region       = "us-east-1"
    encrypt      = true
    use_lockfile = true
  }
}
