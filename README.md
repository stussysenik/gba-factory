# GBA Factory

A Game Boy Advance emulator with a mod ecosystem, wrapped in a Spider-Verse × Jet Set Radio visual identity.

## Status

Phase 1: CPU Core — ARM7TDMI implementation in progress.

## Quick Start

```bash
# Check status
./status.sh

# Run tests
./v test

# Run verification
./verify.sh
```

## Architecture

```
gba-factory/
  kernel/          — emulator core
    cpu/           — ARM7TDMI CPU
    ppu/           — picture processing unit
    apu/           — audio processing unit
    mmu/           — memory management unit
  ui/              — interface (Spider-Verse × Jet Set Radio)
    chrome/        — application chrome
    artboard/      — emulator screen
    palette/       — color management
  ds/              — design system tokens
  mods/            — mod system
  store/           — community features
  openspec/        — specs and changes
  DOCS/            — records
  tasks/           — factory state
```

## Factory

This project is built by the factory pattern — `CLAUDE.md` is the law, `DOCS/FACTORY.md` is the mechanism. Every non-trivial change opens an OpenSpec change before code is touched.

## License

MIT
