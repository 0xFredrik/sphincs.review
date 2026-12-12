terraform {
  # Backends can't use variables; these must match infra/bootstrap.
  backend "s3" {
    # Supply the bootstrap bucket through -backend-config=bucket=... at init.
    key          = "prod/terraform.tfstate"
    region       = "us-east-1"
    encrypt      = true
    use_lockfile = true
  }
}
