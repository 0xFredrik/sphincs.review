---
id: SPC-wots
type: spec-section
title: Review WOTS+C chains
summary: Trace the digit sum, counter and chain lengths used to recover a WOTS+C public key.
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
- pin: PIN-R1-spec
  path: formal/Scheme/Spec.lean
  blob: e0a05f3f0523de74b735e7e696c282b4bf7a1022
  permalink: https://github.com/ethereum/lean-sphincs/blob/a6d1db60a25539857124079b45ddc0c08d9fca65/formal/Scheme/Spec.lean
  symbol: wotsPkFromSig
license: MIT
links:
- type: part-of
  target: PIN-R1-spec
---

# Review WOTS+C chains

Trace the digit sum, counter and chain lengths used to recover a WOTS+C public key.

[Read the pinned source](https://github.com/ethereum/lean-sphincs/blob/a6d1db60a25539857124079b45ddc0c08d9fca65/formal/Scheme/Spec.lean).
