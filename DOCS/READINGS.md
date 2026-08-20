# READINGS.md — Evidence Base

Each entry: source, mechanism-level takeaway, spec-impact line.

---

## ARM7TDMI Technical Reference Manual (ARM DDI 0029G)

**Source**: ARM DDI 0029G, ARM7TDMI Technical Reference Manual
**Mechanism**: The ARM7TDMI is a 32-bit RISC processor with:
- Two instruction sets: ARM (32-bit fixed width) and Thumb (16-bit compressed)
- 3-stage pipeline: Fetch, Decode, Execute
- 7 processor modes with banked registers
- Barrel shifter for second operand processing
- Condition codes on every ARM instruction
- 7 exception types with vector table at 0x00000000-0x0000001C

**Spec-impact**: CPU core implementation must follow this manual exactly. Every instruction behavior, flag update, and pipeline effect is specified here.

---

## GBA Technical Documentation (GBATEK)

**Source**: GBATEK — GBA Technical Documentation (Martin Korth)
**Mechanism**: The GBA hardware map:
- ARM7TDMI-S CPU at 16.78 MHz
- 256 KB EWRAM, 32 KB IWRAM
- 96 KB VRAM, 1 KB OAM, 1 KB palette
- PPU supports 6 display modes (0-5)
- 4 DMA channels, 4 timers
- 4 sound channels + 2 FIFO DMA audio channels
- Cartridge ROM up to 32 MB

**Spec-impact**: Memory map, register addresses, and hardware behavior defined here. The MMU, PPU, APU, and DMA implementations reference this.

---

## Spider-Verse Animation Style

**Source**: Spider-Man: Into the Spider-Verse (2018), Spider-Man: Across the Spider-Verse (2023)
**Mechanism**: The visual style features:
- Cel-shaded rendering with hard edges
- Halftone dot patterns (Ben-Day dots) for shadows and texture
- Bold black outlines on every shape
- Kinetic energy — motion lines, smear frames, impact frames
- The "boil" of hand-drawn animation (slight frame-to-frame variation)
- Comic book panel layouts and onomatopoeia
- Saturated color palette with dramatic lighting

**Spec-impact**: UI chrome, emulator frame, and all visual elements must use cel-shading, halftone patterns, bold outlines, and kinetic energy effects.

---

## Jet Set Radio Visual Identity

**Source**: Jet Set Radio (2000), Jet Set Radio Future (2002)
**Mechanism**: The visual identity features:
- Cel-shaded characters and environments
- Graffiti as a core visual element
- Bold, flat colors with thick outlines
- Street culture aesthetics — urban, rebellious, vibrant
- Spray-paint textures and graffiti tags
- Bright neon colors against concrete backgrounds
- Youth culture energy — movement, speed, style

**Spec-impact**: The UI should incorporate graffiti elements, spray-paint textures, and street culture energy. Color palette should include neon accents against dark concrete backgrounds.

---

## mGBA Emulator Architecture

**Source**: mGBA (endrift/mgba) — open source GBA emulator
**Mechanism**: mGBA architecture:
- CPU: ARM7TDMI interpreter with instruction pipeline
- PPU: Scanline renderer with mode 0-5 support
- APU: 4 square/noise channels + 2 FIFO DMA audio
- DMA: 4 channels with timing modes
- Cartridge: ROM, SRAM, EEPROM, Flash save types
- Save states via serialization

**Spec-impact**: Reference implementation for compatibility. Our implementation should match mGBA's behavior for game compatibility.

---

## OpenSpec (fission-ai/openspec)

**Source**: OpenSpec — spec-driven workflow tool
**Mechanism**: OpenSpec provides:
- Change management via proposal + spec + tasks
- GIVEN/WHEN/THEN scenario format for requirements
- Approval workflow for changes
- Living specs as source of truth

**Spec-impact**: Every non-trivial change follows the OpenSpec format. Specs are the source of truth, code is a projection.
