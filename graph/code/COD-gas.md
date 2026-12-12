---
id: COD-gas
type: code-location
title: Interpret the published gas figures
summary: Separate the reported execution costs from calldata accounting and document build assumptions.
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
  path: evm/gas.json
  blob: 1ea076adb6815135ebf59b163c4168e485043a95
  permalink: https://github.com/ethereum/lean-sphincs/blob/a6d1db60a25539857124079b45ddc0c08d9fca65/evm/gas.json
license: MIT
links:
- type: part-of
  target: IMP-evm
---

# Interpret the published gas figures

Separate the reported execution costs from calldata accounting and document build assumptions.

[Read the pinned source](https://github.com/ethereum/lean-sphincs/blob/a6d1db60a25539857124079b45ddc0c08d9fca65/evm/gas.json).
