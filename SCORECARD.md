# Competition Scorecard (`SCORECARD.md`)

> **规则**：由 `gate1-scout.mjs <slug> --out SCORECARD.md` 自动生成。禁止篡改 Gate 0/1 锁死字段与 `gate1_fingerprint`。

## Gate 0: 选场 EV 与预算帽
- **slug**: `best-maze-game-20261212-1200`
- **category**: `Games`
- **track_type**: `VISUAL_GAME`
- **assigned_model_tier**: `STRONG`
- **required_track_skill**: `skills/tracks/game-design/SKILL.md`
- **override_strong_proof**: `false`
- **prize_total_usd**: `100.00`
- **paid_places**: `50`
- **min_prize_at_paid_line_usd**: `1.00`
- **entry_fee_usd**: `0.00`
- **current_submissions**: `0`
- **deadline_cst**: `2026-12-13 20:00 CST`
- **budget_cap_usd**: `0.25`

## Gate 1: 评分函数与 SOTA 摸底（目标 = `Rank #paidPlaces`，非 baseline）
- **scoring_formula**: `judge (program/v1) blind_swiss: dossier collage (cover first, 60%+) + source/function outline, pairwise Swiss rounds; rank #50 is the paid line`
- **tie_break**: `none`
- **judge_visibility**: `blind_swiss`
- **leader_1_score**: `BLIND_WITHHELD`
- **leader_1_detail**: `BLIND_WITHHELD (check prior series finals)`
- **paid_line_score**: `BLIND_WITHHELD`
- **paid_line_detail**: `BLIND_WITHHELD (check prior series finals)`
- **house_baseline_score**: `not in top 0`
- **gate1_verdict**: `GO`
- **gate1_fingerprint**: `fa1da228734a02b9`

## Gate 2: 本地评测与消融记录
- **local_eval_cmd**: `node test.mjs`
- **our_local_score**: `65/65 headless tests PASS (visual track, no numeric grade-local)`
- **gap_to_paid_line**: `BLIND_WITHHELD: paid line not observable pre-submission; competitiveness judged on dossier vs prior series finals`
- **token_cost_usd**: `0.00`

| Round | Hypothesis / Change | Local Score | Gap to `#paidPlaces` | Token Cost ($) | Keep? |
|---|---|---:|---:|---:|---|
| v1 | three fog-bound harbour mazes, brass key + lighthouse gate, inking chart, timed & counted run | 57/57 tests PASS | BLIND_WITHHELD | 0.00 | yes |

## Gate 3: 终审签批（pre-review → 总包 → final preflight）
- **submission_commit**: `b3a7d06`
- **opens_at_cst**: `2026-12-12 20:00 CST`
- **build_session_start_cst**: `2026-12-12 20:02 CST`
- **review_round**: `2`
- **dead_ui_and_exploit_tested**: `true`
- **manager_verdict**: `PENDING`
- **manager_notes**: `TODO`
