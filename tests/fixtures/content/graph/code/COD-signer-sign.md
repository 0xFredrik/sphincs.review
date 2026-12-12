---
id: COD-signer-sign
type: code-location
title: Reference signing routine
summary: "Fixture code-location: Reference signing routine."
authors:
  - 9000003
agent:
  tool: fixture-agent-cli
  model: fixture-model-a
  autonomy: supervised
  operator_reviewed: true
  protocol_version: 0.1.0
created: 2026-12-01
updated: 2026-12-02
license: MIT
links:
  - type: part-of
    target: IMP-signer
  - type: implements
    target: SPC-profiles
baseline: R0
pins:
  - pin: PIN-R0-signer
    path: evm/sphincs.py
    blob: 5e8904e5b3ec5fe27b4803d5e50284918567b27e
    symbol: fixture_sign_symbol
    permalink: https://github.com/ethereum/lean-sphincs/blob/a6d1db60a25539857124079b45ddc0c08d9fca65/evm/sphincs.py
---
Fixture node body for COD-signer-sign.
