# ROADMAP.md — When, and Behind Which Gate

## Phase 1: CPU Core (Foundation) — Current
**Gate**: cpu-tests.ts passes

- [ ] ARM7TDMI register file and mode switching
- [ ] ARM instruction decoder and executor
- [ ] Thumb instruction decoder and executor
- [ ] 3-stage pipeline with refill on branch
- [ ] Exception and interrupt handling
- [ ] MMU stub with memory map
- [ ] Bus interface

## Phase 2: PPU (The Screen)
**Gate**: ppu-tests.ts passes, visual comparison against reference frames

- [ ] Display control registers
- [ ] Background modes 0-5
- [ ] Sprite rendering (OAM, affine, mosaic)
- [ ] Windowing
- [ ] Color effects (alpha blend, brightness)
- [ ] Scanline rendering

## Phase 3: Cartridge + ROM Loading
**Gate**: cartridge-tests.ts passes, commercial ROMs load

- [ ] ROM mapping and reading
- [ ] SRAM save data
- [ ] EEPROM save data
- [ ] Flash save data
- [ ] RTC (real-time clock)
- [ ] ROM info extraction

## Phase 4: APU (The Ears)
**Gate**: apu-tests.ts passes, audio output within tolerance

- [ ] Square wave channels (1, 2)
- [ ] Wave channel (3)
- [ ] Noise channel (4)
- [ ] DMA audio (FIFO A, FIFO B)
- [ ] Mixing and output

## Phase 5: DMA + Timers
**Gate**: dma-tests.ts passes

- [ ] 4 DMA channels (immediate, V-blank, H-blank, FIFO)
- [ ] 4 timers (cascadable, IRQ on overflow)

## Phase 6: Input
**Gate**: input-tests.ts passes

- [ ] GBA button mapping
- [ ] Keyboard mapping
- [ ] Gamepad API support

## Phase 7: UI Shell
**Gate**: ui-tests.ts passes, user visual review

- [ ] Spider-Verse × Jet Set Radio interface
- [ ] ROM browser with halftone thumbnails
- [ ] Settings panel
- [ ] Debugger (CPU, PPU, memory)
- [ ] Save state UI

## Phase 8: Mod System
**Gate**: mod-tests.ts passes

- [ ] ROM patching (IPS/UPS/BPS)
- [ ] Texture replacement pipeline
- [ ] Code injection hooks
- [ ] Shader pipeline
- [ ] Mod packaging format

## Phase 9: Store/Community
**Gate**: user review

- [ ] Mod browser
- [ ] User profiles
- [ ] Rating system
- [ ] Featured content
