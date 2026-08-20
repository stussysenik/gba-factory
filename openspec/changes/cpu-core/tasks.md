# Tasks: ARM7TDMI CPU Core

## Phase 1: Register File & State

- [ ] **T1**: Register file implementation — 16 visible registers, banked registers for FIQ/IRQ/Svc/Abt/Und modes, CPSR, SPSR
- [ ] **T2**: Processor mode switching — User, FIQ, IRQ, Svc, Abt, Und, Sys modes with correct banked register mapping
- [ ] **T3**: CPSR flag manipulation — N, Z, C, V, I, F, T flag read/write
- [ ] **T4**: Condition code evaluation — EQ, NE, CS, CC, MI, PL, VS, VC, HI, LS, GE, LT, GT, LE, AL

## Phase 2: ARM Instruction Set

- [ ] **T5**: ARM instruction decoder — 32-bit instruction decode with condition, opcode, operands
- [ ] **T6**: Barrel shifter — LSL, LSR, ASR, ROR, RRX with shift amounts from immediate or register
- [ ] **T7**: Data processing instructions — AND, EOR, SUB, RSB, ADD, ADC, SBC, RSC, TST, TEQ, CMP, CMP, ORR, MOV, BIC, MVN
- [ ] **T8**: Multiply instructions — MUL, MLA, UMULL, UMLAL, SMULL, SMLAL
- [ ] **T9**: Branch instructions — B, BL, BX, BLX
- [ ] **T10**: Single load/store — LDR, STR, LDRB, STRB with pre/post indexing, up/down, writeback
- [ ] **T11**: Multiple load/store — LDM, STM with IA, IB, DA, DB variants
- [ ] **T12**: Status register transfer — MRS, MSR (register and immediate)
- [ ] **T13**: Swap instructions — SWP, SWPB
- [ ] **T14**: Software interrupt — SWI

## Phase 3: Thumb Instruction Set

- [ ] **T15**: Thumb instruction decoder — 16-bit instruction decode
- [ ] **T16**: Thumb move/compare/add/subtract immediate — MOV, CMP, ADD, SUB (immediate)
- [ ] **T17**: Thumb ALU operations — AND, EOR, LSL, LSR, ASR, ADC, SBC, ROR, TST, NEG, CMP, CMN, ORR, MUL, BIC, MVN
- [ ] **T18**: Thumb high register operations — ADD, CMP, MOV, BX
- [ ] **T19**: Thumb load/store — LDR, STR (register and immediate offset), LDRB, STRB, LDRH, STRH, LDRSB, LDRSH
- [ ] **T20**: Thumb load/store multiple — PUSH, POP
- [ ] **T21**: Thumb branch — B (conditional/unconditional), BL (long branch via two instructions), BX

## Phase 4: Pipeline & Exceptions

- [ ] **T22**: 3-stage pipeline — Fetch, Decode, Execute with PC = current + 8 (ARM) or +4 (Thumb)
- [ ] **T23]: Pipeline refill on branch — flush and refetch from target
- [ ] **T24**: Exception entry — save CPSR to SPSR, set mode, disable interrupts, jump to vector
- [ ] **T25**: Exception return — restore CPSR from SPSR, jump to return address
- [ ] **T26**: All 7 exception types — Reset, Undef, SWI, Prefetch, Data, IRQ, FIQ

## Phase 5: Memory Interface

- [ ] **T27**: MMU stub — memory region table, read/write dispatch
- [ ] **T28**: Bus implementation — 8/16/32-bit read/write with address decoding
- [ ] **T29**: Memory map — ROM, SRAM, I/O, Palette, VRAM, OAM regions

## Phase 6: Integration & Testing

- [ ] **T30**: CPU step function — fetch-decode-execute cycle with cycle counting
- [ ] **T31**: Test harness — load test ROM, run to completion, compare state
- [ ] **T32**: armwrestler compatibility — pass all test cases
- [ ] **T33**: gba-tests compatibility — pass timing and instruction tests
