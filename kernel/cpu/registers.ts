/**
 * ARM7TDMI Register File
 *
 * 37 total registers:
 * - 16 visible (R0-R15), where R15 = PC
 * - Banked registers for each privileged mode
 * - CPSR (current program status) + SPSR (saved program status) per mode
 *
 * Processor modes:
 * - User (usr): 0x10 — non-privileged
 * - FIQ (fiq): 0x11 — fast interrupt
 * - IRQ (irq): 0x12 — normal interrupt
 * - Svc (svc): 0x13 — supervisor (reset/SWI)
 * - Abt (abt): 0x17 — abort
 * - Und (und): 0x1B — undefined
 * - Sys (sys): 0x1F — system (privileged, shares User regs)
 */

export enum Mode {
  User = 0x10,
  FIQ = 0x11,
  IRQ = 0x12,
  Svc = 0x13,
  Abt = 0x17,
  Und = 0x1B,
  Sys = 0x1F,
}

export enum Flag {
  N = 31, // Negative
  Z = 30, // Zero
  C = 29, // Carry
  V = 28, // Overflow
  I = 7,  // IRQ disable
  F = 6,  // FIQ disable
  T = 5,  // Thumb mode
}

/** Which registers are banked per mode */
const BANKED_OFFSETS: Record<Mode, { r13: number; r14: number; spsr: number } | null> = {
  [Mode.User]: null, // User and Sys share the same physical registers
  [Mode.FIQ]: { r13: 16, r14: 17, spsr: 18 }, // R8-R12 also banked for FIQ (19-23)
  [Mode.IRQ]: { r13: 24, r14: 25, spsr: 26 },
  [Mode.Svc]: { r13: 27, r14: 28, spsr: 29 },
  [Mode.Abt]: { r13: 30, r14: 31, spsr: 32 },
  [Mode.Und]: { r13: 33, r14: 34, spsr: 35 },
  [Mode.Sys]: null,
};

/** FIQ-only banked registers R8-R12 */
const FIQ_BANKED_OFFSET = 19; // R8_fiq = 19, R9_fiq = 20, ..., R12_fiq = 23

export class Registers {
  // Physical register file: 37 32-bit words
  private r: Uint32Array;

  constructor() {
    this.r = new Uint32Array(37);
    this.reset();
  }

  reset(): void {
    this.r.fill(0);
    this.mode = Mode.Svc;
    this.cpsr = Mode.Svc | (1 << Flag.I) | (1 << Flag.F); // Svc mode, IRQ+FIQ disabled
  }

  /** Current processor mode */
  mode: Mode = Mode.User;

  /** Current Program Status Register (alias for r[16] conceptually) */
  get cpsr(): number {
    return this.r[16];
  }
  set cpsr(val: number) {
    this.r[16] = val;
    this.mode = (val & 0x1F) as Mode;
  }

  /** Saved Program Status Register for current mode */
  get spsr(): number {
    const banked = BANKED_OFFSETS[this.mode];
    if (!banked) return this.cpsr; // User/Sys have no SPSR
    return this.r[banked.spsr];
  }
  set spsr(val: number) {
    const banked = BANKED_OFFSETS[this.mode];
    if (!banked) return;
    this.r[banked.spsr] = val;
  }

  /** Get register value with banking applied */
  get(n: number): number {
    if (n < 0 || n > 15) throw new Error(`Invalid register R${n}`);

    // FIQ mode banks R8-R12
    if (this.mode === Mode.FIQ && n >= 8 && n <= 12) {
      return this.r[FIQ_BANKED_OFFSET + (n - 8)];
    }

    // R13 and R14 are banked for all privileged modes except FIQ (handled above)
    if (n === 13 || n === 14) {
      const banked = BANKED_OFFSETS[this.mode];
      if (banked) {
        return this.r[banked[n]];
      }
    }

    return this.r[n];
  }

  /** Set register value with banking applied */
  set(n: number, val: number): void {
    if (n < 0 || n > 15) throw new Error(`Invalid register R${n}`);

    if (this.mode === Mode.FIQ && n >= 8 && n <= 12) {
      this.r[FIQ_BANKED_OFFSET + (n - 8)] = val >>> 0;
      return;
    }

    if (n === 13 || n === 14) {
      const banked = BANKED_OFFSETS[this.mode];
      if (banked) {
        this.r[banked[n]] = val >>> 0;
        return;
      }
    }

    this.r[n] = val >>> 0;
  }

  /** Get PC (R15) — always the same physical register */
  get pc(): number {
    return this.r[15];
  }
  set pc(val: number) {
    this.r[15] = val >>> 0;
  }

  /** Get stack pointer (R13) with banking */
  get sp(): number {
    return this.get(13);
  }
  set sp(val: number) {
    this.set(13, val >>> 0);
  }

  /** Get link register (R14) with banking */
  get lr(): number {
    return this.get(14);
  }
  set lr(val: number) {
    this.set(14, val >>> 0);
  }

  /** Read a flag from CPSR */
  flag(f: Flag): boolean {
    return ((this.cpsr >> f) & 1) === 1;
  }

  /** Set a flag in CPSR */
  setFlag(f: Flag, val: boolean): void {
    if (val) {
      this.cpsr = this.cpsr | (1 << f);
    } else {
      this.cpsr = this.cpsr & ~(1 << f);
    }
  }

  /** Check if current mode is Thumb */
  get thumb(): boolean {
    return this.flag(Flag.T);
  }
  set thumb(val: boolean) {
    this.setFlag(Flag.T, val);
  }

  /** Switch processor mode */
  setMode(newMode: Mode): void {
    this.cpsr = (this.cpsr & ~0x1F) | newMode;
  }

  /** Enter exception mode — returns the physical register offset for SPSR */
  enterException(newMode: Mode, returnAddr: number, disableIRQ: boolean = true): void {
    const oldCpsr = this.cpsr;
    this.setMode(newMode);
    this.spsr = oldCpsr;
    this.lr = returnAddr;
    if (disableIRQ) {
      this.setFlag(Flag.I, true);
    }
  }

  /** Return from exception — restore CPSR from SPSR */
  returnFromException(returnAddr: number): void {
    const spsrVal = this.spsr;
    this.cpsr = spsrVal; // This also switches mode back
    this.pc = returnAddr;
  }
}
