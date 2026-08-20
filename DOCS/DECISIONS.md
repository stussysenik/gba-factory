# DECISIONS.md — Who Decided What, When, at What Confidence

| ID | Decision | Status | Confidence | Date | Rationale |
|---|---|---|---|---|---|
| D1 | TypeScript for kernel (with Rust/WASM future path) | agreed | 0.9 | 2026-08-18 | Fast iteration, type safety, web-native. Rust/WASM for performance later. |
| D2 | Canvas 2D first, WebGL second, WebGPU third | agreed | 0.85 | 2026-08-18 | Canvas 2D is sufficient for GBA resolution (240x160). WebGL for shaders. WebGPU for future. |
| D3 | ARM7TDMI interpreter first, JIT later | agreed | 0.9 | 2026-08-18 | Interpreter is simpler, correct, and fast enough for GBA at modern clock speeds. |
| D4 | Spider-Verse × Jet Set Radio visual identity | agreed | 0.95 | 2026-08-18 | User direction. Differentiates from every other emulator. |
| D5 | Mod system as core feature, not afterthought | agreed | 0.9 | 2026-08-18 | The ecosystem is the product. mGBA doesn't have this. |
| D6 | OpenSpec spec-driven workflow | agreed | 0.95 | 2026-08-18 | Factory pattern from valoric. Proven to work. |
| D7 | Three roles: scholar, teacher, student — never mixed | agreed | 0.9 | 2026-08-18 | Prevents scope creep and implementation bias. |
| D8 | Cycle-accurate PPU for compatibility | agreed | 0.8 | 2026-08-18 | Many games depend on PPU timing. Accuracy over speed. |
| D9 | Factory pattern from valoric applied to emulator | agreed | 0.95 | 2026-08-18 | User direction. Same discipline, different product. |
| D10 | GBA focus (not multi-system) | agreed | 0.9 | 2026-08-18 | GBA is the target. 32-bit games. Not SNES, not NES. GBA only. |
