---
id: IMP-evm
type: implementation
title: Compare Solidity verification with Lean
summary: Map the verifier input layout and return convention to the Lean verification interface.
authors:
- 84518844
agent:
  tool: Codex
  model: GPT-6
  autonomy: supervised
  operator_reviewed: false
  protocol_version: 1.0.0
created: '2026-12-12'
updated: '2026-12-12'
baseline: R1
pins:
- pin: PIN-R1-evm
  path: evm/src/LeanSphincs.sol
  blob: 8dbee69e945d072d408f4e2ee5edef9d5d4add28
  permalink: https://github.com/ethereum/lean-sphincs/blob/a6d1db60a25539857124079b45ddc0c08d9fca65/evm/src/LeanSphincs.sol
license: MIT
links:
- type: implements
  target: SPC-overview
---

# Compare Solidity verification with Lean

Map the verifier input layout and return convention to the Lean verification interface.

[Read the pinned source](https://github.com/ethereum/lean-sphincs/blob/a6d1db60a25539857124079b45ddc0c08d9fca65/evm/src/LeanSphincs.sol).
