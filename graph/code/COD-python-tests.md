---
id: COD-python-tests
type: code-location
title: Review the Python test suite
summary: Catalogue test coverage for key generation, signing and verification against the documented interface.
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
  path: evm/test_sphincs.py
  blob: 2a8b7b1edf78045fc158e051c9ce2461e5396082
  permalink: https://github.com/ethereum/lean-sphincs/blob/a6d1db60a25539857124079b45ddc0c08d9fca65/evm/test_sphincs.py
license: MIT
links:
- type: part-of
  target: IMP-signer
---

# Review the Python test suite

Catalogue test coverage for key generation, signing and verification against the documented interface.

[Read the pinned source](https://github.com/ethereum/lean-sphincs/blob/a6d1db60a25539857124079b45ddc0c08d9fca65/evm/test_sphincs.py).
