# AGENTS.md — Universal Agent Bootstrap & Multi-Implementation Harness

**Every model reads this file first.** The documents are the source of truth. The gates are the quality enforcement. The model is a replaceable builder.

## Multi-Implementation Lineage & Repository Map

GBA-Factory is designed as a universal emulator platform across linked repository implementations:

1. **`~/Desktop/gba-factory` (Main Repo — Core Emulator)**
   - **Engine**: TypeScript / Canvas 2D / WebGL / WebGPU
   - **Role**: GBA emulator core, mod ecosystem, community platform
   - **Kernel**: ARM7TDMI CPU, PPU, APU, MMU, DMA, Timers — all TypeScript
   - **UI**: Spider-Verse × Jet Set Radio visual identity, canvas-based rendering
   - **IR**: Complete emulator state model — CPU registers, VRAM, OAM, palette, IO

2. **`~/Desktop/gba-factory-rust` (Rust Kernel — Future)**
   - **Engine**: Rust / WASM / wgpu
   - **Role**: High-performance kernel compiled to WASM for web deployment
   - **Status**: Planned. TypeScript kernel is the proof bench.

---

## Boot Sequence — In Order, Every Session

1. **This file** — `AGENTS.md` (shared bootstrap & repository map)
2. **`CLAUDE.md`** — local working law; what must be true
3. **`DOCS/AGENT-REASONING.md`** — the -1→0→1 execution contract
4. **`DOCS/EXECUTION-STYLE.md`** — the artisan loop
5. **`tasks/state.json`** — where the build stands right now
6. **`DOCS/PRODUCT.mdx`** — live thesis, canon, evidence, decisions, and open gates

Do not read broadly. Read the slice's spec and its source. Research is 2–3 targeted reads per question, not a full-repo scan.

---

## The Document Map — Where Each Question Is Answered

| Question | Primary File |
|---|---|
| What must be true? | `CLAUDE.md` |
| How is it built and verified? | `DOCS/FACTORY.md` |
| How does an artisan session execute? | `DOCS/EXECUTION-STYLE.md` |
| What are we pointing at? | `DOCS/PRODUCT.mdx` |
| What can a person actually do? | `DOCS/PRODUCT.mdx` |
| When, and behind which gate? | `DOCS/ROADMAP.md` |
| Who decided what, at what confidence? | `DOCS/DECISIONS.md` |
| How does a third party parse the log? | `DOCS/FORMAT.md` |
| Where does the build stand? | `tasks/state.json` |
| What happened, in order? | `tasks/session.log` |
| What colors, sizes, spacing? | `ds/tokens.json` |
| What games, which order? | `DOCS/GAME-LADDER.md` |
| How does the mod system work? | `DOCS/MOD-SYSTEM.md` |
| What is the product strategy? | `DOCS/PRODUCT-STRATEGY.md` |
| What is the git discipline? | `DOCS/GIT-PROTOCOL.md` |

A settled question is re-read, never re-derived.

---

## Before Acting — The Five Gates

1. Translate the raw request from `-1 -> 0`: user, job, artifact, constraints, approval boundary, loss functions, mode, and falsifiable gate.
2. Translate the brief from `0 -> 1`: relevant context, red repro, smallest vertical slice, focused verification, critic pass, and durable checkpoint.
3. State facts, inferences, hypotheses, and `NOT PROVEN` claims separately.
4. Ask only a blocking question. Otherwise choose a reversible default and act.
5. Never use generated LOC, agent activity, or green internal tests as a substitute for user value, trust, payment, or artifact quality.

---

## Design System Discipline — Every Pixel, Every Session

The token set is closed (`ds/tokens.json`). Every surface paints `UI = f(theme, document)`.

**Spider-Verse × Jet Set Radio palette:**
- **Primary**: Spider-Verse red (#E23636), royal blue (#1E3A8A), purple (#7C3AED)
- **Accent**: Jet Set Radio green (#00FF88), neon pink (#FF006E), orange (#FF6B35)
- **Neutral**: Off-black (#0D0D0D), concrete (#1A1A2E), steel (#2D2D44), bone (#F0EDE8)
- **Halftone**: Dot patterns for shadows and transitions

A hex literal, a px literal, or a color outside this set is a defect. A new token is a decision, not a convenience.

---

## Emulator Quality — The Accuracy Gate

Every subsystem must pass:
1. **CPU**: Instruction accuracy against reference (ARM7TDMI manual + test ROMs)
2. **PPU**: Pixel-perfect rendering against known-good frames
3. **APU**: Audio output within tolerance of reference
4. **Timing**: Cycle-accurate where it affects gameplay
5. **Compatibility**: Target game ladder boots and plays
6. **Mods**: Mod loading, patching, and hook system functional

---

## Operational Rules & Kintsugi Learning

- **Git Protocol**: Every agent commits its finished work automatically — a phase whose gates are green on a settled tree is committed by the agent so the next agent starts clean.
- **Kintsugi Learning**: Refusals are recorded automatically as labeled data. Every error logged with path and rule informs the next repair.
