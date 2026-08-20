# Proposal: ARM7TDMI CPU Core

> **Language: TypeScript.** Depends on: none (this is the foundation).
> Proposal + spec + tasks; no code until the user approves.

## Why

The CPU is the foundation of the emulator. Without a working CPU, nothing else
can exist — no PPU, no APU, no ROM loading, no mods. The ARM7TDMI is a 32-bit
RISC processor with two instruction sets (ARM and Thumb), seven processor modes,
and a 3-stage pipeline. Getting this right is the single highest-leverage unit
of work.

The product is a GBA emulator. The GBA's CPU is an ARM7TDMI running at 16.78 MHz.
Every game, every mod, every save state depends on this core being accurate.

## The finding: a clean-slate implementation from the manual

The ARM7TDMI Technical Reference Manual (ARM DDI 0029G) specifies the complete
instruction set, pipeline behavior, and exception model. The GBA uses the
ARM7TDMI-S (synthesizable) variant, which is functionally identical for emulation.

What is needed:
- **Register file**: 37 registers (16 visible + banked), 2 status registers (CPSR, SPSR)
- **ARM instruction set**: ~40 instructions, condition codes, barrel shifter
- **Thumb instruction set**: ~25 instructions, compressed 16-bit encoding
- **Pipeline**: 3-stage (Fetch, Decode, Execute) with pipeline refill on branch
- **Exceptions**: 7 types (Reset, Undef, SWI, Prefetch, Data, IRQ, FIQ)
- **Memory interface**: MMU for address decoding (stubbed initially)

## What Changes

- **`kernel/cpu/registers.ts`** — Register file, CPSR/SPSR, mode switching
- **`kernel/cpu/arm.ts`** — ARM instruction decoder and executor
- **`kernel/cpu/thumb.ts`** — Thumb instruction decoder and executor
- **`kernel/cpu/pipeline.ts`** — 3-stage pipeline modeling
- **`kernel/cpu/exceptions.ts`** — Exception and interrupt handling
- **`kernel/cpu/cpu.ts`** — CPU state machine, step function, public API
- **`kernel/mmu/mmu.ts`** — Memory management unit (stub → full)
- **`kernel/bus.ts`** — Address bus connecting CPU to memory regions

## What This Change Does Not Do

Each is a named later thing; this change refuses rather than approximates it:

- **JIT recompilation.** Interpreter first. JIT is a Phase 2 optimization.
- **Cycle-accurate timing.** Functional correctness first. Timing comes with DMA/timers.
- **PPU/APU/DMA integration.** The bus stubs these regions. They get filled in later.
- **Save states.** Serialization comes after the state model is stable.
- **Debugger.** The CPU exposes state for a debugger, but the debugger is Phase 7.

## Capabilities

- `cpu-arm` — ARM mode instruction set (data processing, branch, load/store, multiply, swap, status register transfer)
- `cpu-thumb` — Thumb mode instruction set (move/compare/add/sub, ALU ops, branch, load/store, push/pop, SWI)
- `cpu-pipeline` — 3-stage pipeline with refill on branch
- `cpu-exceptions` — All 7 exception types with correct entry/exit
- `cpu-mmu` — Memory interface with region decoding

## Dependencies and blast radius

- **None.** This is the foundation. Everything else depends on this.
- The MMU stub defines the memory map that PPU/APU will later fill.
- The bus defines the read/write interface that all subsystems use.

## Open questions for the user

1. **Test ROMs.** Use armwrestler, fuzzicks, and gba-tests as the accuracy reference?
   Recommend yes — these are the standard ARM7TDMI test suites. (0.9)

2. **Initial ROM.** Start with a simple homebrew test ROM or jump straight to
   commercial game compatibility? Recommend homebrew first — faster iteration. (0.85)
