---
id: IMP-generator
type: implementation
title: Trace generation of the EVM verifier
summary: Map parameter sources to generated outputs and document how to identify a matching revision.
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
- pin: PIN-R1-tooling
  path: evm/gen.py
  blob: 0ea44d14e8be1e401c1a8d6ffc0e0031ea44b242
  permalink: https://github.com/ethereum/lean-sphincs/blob/a6d1db60a25539857124079b45ddc0c08d9fca65/evm/gen.py
license: MIT
links:
- type: implements
  target: SPC-overview
---

# Trace generation of the EVM verifier

Map parameter sources to generated outputs and document how to identify a matching revision.

[Read the pinned source](https://github.com/ethereum/lean-sphincs/blob/a6d1db60a25539857124079b45ddc0c08d9fca65/evm/gen.py).
