# GBA-Factory — Working Agreement

## Session Start (mandatory)

- **Read `DOCS/FACTORY.md` first** — the operating manual: roles, the loop, the six records, provenance trace, gate rules. This file is the law; FACTORY.md is the mechanism. Where they disagree, this file wins.
- Then review `tasks/lessons.md` and `DOCS/DECISIONS.md` statuses before proposing anything.
- **`DOCS/PRODUCT.mdx`** is the single live source of truth: thesis, canon, evidence, decisions, roadmap, journey, falsifiers, open gates.

## The Factory Is the Team

CLAUDE.md + the automated factory **replaces iterations of staff-level output**. One document and one factory give anyone — a PM, a designer, a solo founder — the ability to build what teams would produce. The factory is not a tool that assists a team; the factory **is** the team.

**Distributed on local machines.** Every machine that has this repo has the working parts. No server dependency. The factory runs locally, produces gate-verified output, and the user reviews and commits.

**Highest optimization gains first.** Every session asks: "what is the single change that moves the most needles?" and does that one. No filler, no scaffolding, no work that serves no demo.

## The Product — GBA Emulator Platform with Mods

A full-featured Game Boy Advance emulator with a mod ecosystem. The visual identity is **Spider-Verse animation style meets Jet Set Radio** — cel-shaded, graffiti-inflected, halftone dots, bold outlines, kinetic energy, street culture vibrancy. The emulation is cycle-accurate where it matters, fast where it doesn't.

**The ambition:** compete with the early SEGA games' feel and the Roblox ecosystem model. A platform where GBA games live, mods transform them, and the community builds on top.

**Target class:** mGBA, RetroArch, OpenEmu — but with the visual identity and mod ecosystem those don't have. The emulator is the substrate; the mod platform is the product.

## Primitive Law — the emulator kernel

**The kernel is the emulator.** ARM7TDMI CPU, PPU (picture processing unit), APU (audio processing unit), DMA, timers, MMU — these are the primitives. Every widening of the primitive set must be argued as one.

- **CPU first.** The ARM7TDMI is the foundation. Get it right, everything else follows.
- **PPU second.** The screen is the product. A frame that doesn't render correctly is a failed product.
- **APU third.** Audio completes the experience. Silence is a defect.
- **Cartridge fourth.** Games load from ROM. No ROM loading = no product.
- **Mods fifth.** The ecosystem layer. Mods transform loaded games.

**The IR is timeless.** The emulator's internal representation (CPU state, VRAM, OAM, palette) is the source of truth. Every frontend (canvas, WebGL, WebGPU) is a rendering target, never a second source of truth.

## Parametric Law — every property is a named parameter

**Nothing in the interface is a literal; everything is a parameter.** One row of `(name, type, domain, value)`. A color, a rect, a gap, a type step, a duration, a binding: same shape, same grain.

**The visual state of the app is exactly the vector of those values**, and nothing else is state — which is why undo, hypertime, morph, the code view and the served page are all reading one thing.

## Visual Identity — Spider-Verse × Jet Set Radio

The aesthetic is non-negotiable. Every surface, every rendering, every animation must read as:

- **Cel-shaded** — flat colors with hard edges, no gradients unless they're halftone
- **Halftone dots** — Ben-Day dots as a texture, as shadows, as transitions
- **Bold outlines** — thick black outlines on every shape, comic-book style
- **Kinetic energy** — motion lines, impact frames, smear frames, the "boil" of hand-drawn animation
- **Street culture** — graffiti tags, spray-paint textures, urban vibrancy
- **Color** — saturated primaries (Spider-Verse red/blue/purple) with neon accents (Jet Set Radio green/pink/orange)
- **Typography** — bold, compressed, graffiti-adjacent display type; clean monospace for data

**The chrome is neutral so the artboard is the only color on screen.** The emulator screen is the hero. Everything else recedes.

## Factory Priorities — autonomous operation, highest-leverage first

**Priority order:**
1. **CPU core** — ARM7TDMI interpreter, then JIT. The foundation.
2. **PPU** — modes 0-5, sprites, layers, effects. The screen.
3. **Cartridge + ROM loading** — actually playing games.
4. **APU** — sound channels, DMA audio. The ears.
5. **Input** — keyboard/controller mapping. The hands.
6. **UI shell** — the Spider-Verse × Jet Set Radio interface around the emulator.
7. **Mod system** — the ecosystem layer. ROM hacking, texture replacement, code injection.
8. **Store/community** — sharing mods, discovering content.

## Spec-Driven Workflow — OpenSpec is the default

**Every non-trivial change opens an OpenSpec change before code is touched.**

Every change lives at `openspec/changes/<name>/` and contains:

```
openspec/changes/<name>/
  proposal.md     # Why, What Changes, Capabilities, Non-goals
  design.md       # The technical design (optional, for complex changes)
  specs/<name>/
    spec.md       # ADDED Requirements with GIVEN/WHEN/THEN scenarios
  tasks.md        # Checklist of implementable units
```

### Three roles, never mixed in one session

- **Scholar session** — study literature and reference → write entries in `DOCS/READINGS.md`. No opinions without a source; no spec text.
- **Teacher session** — brainstorm → converge → write ONE change (proposal + spec + tasks). Zero implementation code.
- **Student session** — implement exactly one `approved` change, task by task. If the spec is ambiguous, stop and flag it.

## Decision Model

- **Claude decides, user vetoes — for process only** (tooling, sequencing, stack mechanics).
- **Creative outcomes always gate on user review**: GUI look/feel, visual style, product shape — shown visually and approved BEFORE specs harden.

## Face Law — the design does the talking

Target class: mGBA, RetroArch, OpenEmu, Dolphin, PPSSPP. But visually: Spider-Verse animation, Jet Set Radio UI, Street Fighter 6's graffiti mode.

**The emulator is the professional tool, not the toy people outgrow.** Every artifact is judged as the destination, never the on-ramp.

**Neutral voice.** A chrome string is exactly one of three kinds, or it is illegal:
1. **Noun** — what a thing is: `CPU`, `VRAM`, `Layers`.
2. **Value** — what is true right now: `60 FPS`, `100%`, `3 layers`.
3. **Command** — an imperative of ≤2 words on a control: `Reset`, `Share`.

**Density is the signal of a tool.** Chrome type 11/12/14px; rows 24px; controls 24px; panel gutter 8px; hairlines 1px; radii 2/4/6.

**Space is conserved.** A surface's geometry is a function of its slot, never of what happens to be inside it.

## Instrument-First — build the BTS transparent

**A feature is proven by the instrument that reveals it.** A CPU core ships with its debugger, the PPU with its tile/sprite viewer, the APU with its channel mixer. The instrument that makes a subsystem observable is part of that subsystem.

## Surgical Minimalism

- **Everything counts.** Every line, name, and token is justified or absent.
- **Chargeable from day one, no rewrites.** The mod ecosystem seam is designed into the first commit.
- **The real thing as it is.** What is on disk today *is* the product, judged as though a paying client is using it this afternoon.

## Tooling & Layout

- **`sh` orchestrates**: run a thing, check its exit code, sequence gates.
- **TypeScript computes**: anything reading the project's own data — state, tokens, specs, records.
- **No other languages.** Not Python, not Lua, not Rust (yet). Reaching for one means the job was miscategorised.

Folder convention:

| Place | Holds |
|---|---|
| root | entry points — `v`, `verify.sh`, `status.sh` |
| `kernel/` | emulator core — cpu, ppu, apu, mmu, _timer, dma |
| `ui/` | the interface — chrome, artboard, palette |
| `ds/` | design system tokens |
| `mods/` | mod system — loaders, patches, hooks |
| `store/` | community features |
| `openspec/` · `DOCS/` | specs · records |

## Communication Format

- **Lead with the answer or the decision, in one sentence.**
- **One intention per reply.**
- **Do not narrate what you are about to do and then do it.** Do it, then state the result.
- **ELI19.** Peer-level plain language. Explain the mechanism, never the jargon that names it.
- **Every reply ends with the user's next move.** One fork, stated as a choice.

## Context Budget — 150k–200k is the band

150k is the working target, 200k the hard ceiling. Size the unit to the budget, not the budget to the unit. Land at a checkbox, never mid-edit.

### Token discipline

- **Read in slices, never whole files.** Use `Read` with `offset`/`limit`.
- **Grep first, read once.**
- **Filter every command output.**
- **Verify cheap first, cumulative last.**
- **One intention, one file read per turn.**

## The Session Loss Function

```
L  =  (tokens × attempts) / units_landed_green      # lower is better
```

A unit counts when its gate printed exit 0 this session and its tasks.md box is ticked. Optimize the ratio, never a single term.

## Naming Convention

- **IDs**: single word, no type suffix. `cpu` not `cpu-core`, `vram` not `vram-buffer`.
- **Actions**: short imperative verb. `set` not `update-state`, `load` not `load-rom`.
- **Kinds**: 2-4 char abbreviation. `txt` / `btn` / `lst` / `chk`.
- **State fields**: single word lowercase. `pc` not `program-counter`.
- **Capitalization encodes category**: `PascalCase` for types/enums, `UPPER` for constants, `lowercase` for IDs/values/binds.
