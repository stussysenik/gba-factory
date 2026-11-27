# GBA Factory

Game Boy Advance emulator core under construction, gated by an ARM7TDMI test suite.

**Reviewed 2026-11-27** · 2026-08-20 → 2026-08-20 · 1 commit

- **What it is** — GBA emulator scaffold with ARM7TDMI CPU work, a mod system, and a Spider-Verse × Jet Set Radio shell
- **Focus** — Make each emulator subsystem provable before the next one starts
- **Learning outcome** — Watch an instruction decoder grow against reference tests instead of a demo ROM
- **Innovation** — Every non-trivial change opens an OpenSpec change before code, so the gate record stays ahead of the implementation
- **Build** — one-day build, 1 commit

## Screenshots / evidence

`./status.sh` — phase and gate queue at review time (excerpt):

```
  GBA Factory — Status
═══════════════════════════════════════════════════

── Current Phase ──
  Phase 1: CPU Core (Foundation)
```

## Run

```bash
./status.sh
./v test
./verify.sh
```

## Details

CPU tests run via `node --experimental-strip-types --test kernel/cpu/cpu-tests.ts`; Vite serves the UI on port 8011
