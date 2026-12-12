---
id: IMP-signer
type: implementation
title: Compare Python signing with Lean
summary: Trace the reference signing flow against the specification, including profile and message handling.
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
- pin: PIN-R1-signer
  path: evm/sphincs.py
  blob: 5e8904e5b3ec5fe27b4803d5e50284918567b27e
  permalink: https://github.com/ethereum/lean-sphincs/blob/a6d1db60a25539857124079b45ddc0c08d9fca65/evm/sphincs.py
license: MIT
links:
- type: implements
  target: SPC-overview
---

# Compare Python signing with Lean

Trace the reference signing flow against the specification, including profile and message handling.

[Read the pinned source](https://github.com/ethereum/lean-sphincs/blob/a6d1db60a25539857124079b45ddc0c08d9fca65/evm/sphincs.py).
