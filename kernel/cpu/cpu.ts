/**
 * ARM7TDMI CPU Core
 *
 * Implements the ARM7TDMI processor:
 * - 32-bit RISC architecture
 * - Two instruction sets: ARM (32-bit) and Thumb (16-bit)
 * - 3-stage pipeline: Fetch, Decode, Execute
 * - 7 processor modes with banked registers
 * - Barrel shifter for second operand
 * - Condition codes on every instruction
 *
 * Reference: ARM DDI 0029G (ARM7TDMI Technical Reference Manual)
 */

import { Registers, Mode, Flag } from './registers.js';
import { Cond, evalCond, condName } from './conditions.js';
import { ShiftType, shiftImmediate, shiftRegister, decodeImmOperand } from './barrel-shifter.js';
import { MMU } from '../mmu/mmu.js';

/** CPU state */
export class CPU {
  regs: Registers;
  mmu: MMU;

  // Pipeline state
  private pipeline: [number, number, number] = [0, 0, 0]; // [fetch, decode, execute]
  private cycles: number = 0;

  // Halt state
  halted: boolean = false;

  // IRQ/FIQ pending
  irqPending: boolean = false;
  fiqPending: boolean = false;

  constructor(mmu: MMU) {
    this.regs = new Registers();
    this.mmu = mmu;
  }

  reset(): void {
    this.regs.reset();
    this.regs.pc = 0x00000000; // Start at reset vector
    this.halted = false;
    this.cycles = 0;
    this.fillPipeline();
  }

  /** Fill the pipeline after reset or mode change */
  private fillPipeline(): void {
    if (this.regs.thumb) {
      this.pipeline[0] = this.mmu.read16(this.regs.pc);
      this.pipeline[1] = this.mmu.read16(this.regs.pc + 2);
      this.pipeline[2] = this.mmu.read16(this.regs.pc + 4);
      this.regs.pc += 4;
    } else {
      this.pipeline[0] = this.mmu.read32(this.regs.pc);
      this.pipeline[1] = this.mmu.read32(this.regs.pc + 4);
      this.pipeline[2] = this.mmu.read32(this.regs.pc + 8);
      this.regs.pc += 8;
    }
  }

  /** Step one instruction */
  step(): number {
    if (this.halted) {
      if (this.irqPending || this.fiqPending) {
        this.checkInterrupts();
      }
      return 1;
    }

    // Check interrupts before executing
    this.checkInterrupts();

    if (this.regs.thumb) {
      const instr = this.pipeline[2];
      this.pipelineShift();
      this.executeThumb(instr);
    } else {
      const instr = this.pipeline[2];
      this.pipelineShift();
      this.executeARM(instr);
    }

    return this.cycles;
  }

  /** Shift the pipeline */
  private pipelineShift(): void {
    this.pipeline[2] = this.pipeline[1];
    this.pipeline[1] = this.pipeline[0];
    if (this.regs.thumb) {
      this.pipeline[0] = this.mmu.read16(this.regs.pc);
    } else {
      this.pipeline[0] = this.mmu.read32(this.regs.pc);
    }
  }

  /** Flush pipeline and refetch (used on branch) */
  private flushPipeline(): void {
    if (this.regs.thumb) {
      this.pipeline[0] = this.mmu.read16(this.regs.pc);
      this.pipeline[1] = this.mmu.read16(this.regs.pc + 2);
      this.pipeline[2] = this.mmu.read16(this.regs.pc + 4);
      this.regs.pc += 4;
    } else {
      this.pipeline[0] = this.mmu.read32(this.regs.pc);
      this.pipeline[1] = this.mmu.read32(this.regs.pc + 4);
      this.pipeline[2] = this.mmu.read32(this.regs.pc + 8);
      this.regs.pc += 8;
    }
  }

  /** Check and handle interrupts */
  private checkInterrupts(): void {
    if (this.fiqPending && !this.regs.flag(Flag.F)) {
      this.doException(Mode.FIQ, 0x0000001C, this.regs.pc + 4);
      this.fiqPending = false;
    } else if (this.irqPending && !this.regs.flag(Flag.I)) {
      this.doException(Mode.IRQ, 0x00000018, this.regs.pc + 4);
      this.irqPending = false;
    }
  }

  /** Enter an exception */
  private doException(mode: Mode, vector: number, returnAddr: number): void {
    this.regs.enterException(mode, returnAddr, true);
    this.regs.thumb = false; // Enter exceptions in ARM mode
    this.regs.pc = vector;
    this.flushPipeline();
  }

  // =====================================================================
  // ARM Instruction Execution
  // =====================================================================

  private executeARM(instr: number): void {
    const cond = (instr >>> 28) & 0xF;

    // Check condition
    if (!evalCond(cond as Cond, this.regs)) {
      this.regs.pc += 4;
      this.cycles = 1; // NOP cycle
      return;
    }

    const op1 = (instr >>> 25) & 0x7;
    const op2 = (instr >>> 4) & 0xF;

    if (op1 === 0b000) {
      // Data processing / PSR transfer / Multiply
      if ((instr & 0x0FC000F0) === 0x00000090) {
        this.executeMultiply(instr);
      } else if ((instr & 0x0F8000F0) === 0x00800090) {
        this.executeMultiplyLong(instr);
      } else if ((instr & 0x0F8000F0) === 0x01000090) {
        this.executeSwap(instr);
      } else if ((instr & 0x0FFFFFFF) === 0x012FFF10) {
        this.executeBX(instr);
      } else if ((instr & 0x0E000090) === 0x00000090) {
        // Halfword/data transfer (will implement later)
        this.executeLoadStore(instr);
      } else if ((instr & 0x0DB00000) === 0x01000000) {
        this.executePSRTransfer(instr);
      } else {
        this.executeDataProcessing(instr);
      }
    } else if (op1 === 0b001) {
      // Data processing immediate
      this.executeDataProcessing(instr);
    } else if (op1 === 0b010) {
      // Load/Store immediate offset
      this.executeLoadStore(instr);
    } else if (op1 === 0b011) {
      // Load/Store register offset
      if ((instr & 0x00000010) === 0) {
        this.executeLoadStore(instr);
      } else {
        // Undefined instruction
        this.executeUndefined();
      }
    } else if (op1 === 0b100) {
      // Load/Store multiple
      this.executeLoadStoreMultiple(instr);
    } else if (op1 === 0b101) {
      // Branch / Branch with link
      this.executeBranch(instr);
    } else if (op1 === 0b110) {
      // Coprocessor load/store (not implemented on GBA)
      this.executeUndefined();
    } else if (op1 === 0b111) {
      if (instr & 0x02000000) {
        // Software interrupt
        this.executeSWI(instr);
      } else {
        // Coprocessor (not implemented)
        this.executeUndefined();
      }
    }
  }

  // =====================================================================
  // Data Processing Instructions
  // =====================================================================

  private executeDataProcessing(instr: number): void {
    const opcode = (instr >>> 21) & 0xF;
    const s = (instr >>> 20) & 1;
    const rn = (instr >>> 16) & 0xF;
    const rd = (instr >>> 12) & 0xF;
    const imm = (instr >>> 25) & 1;

    let operand2: number;
    let carryOut: boolean;

    if (imm) {
      // Immediate operand
      const immVal = instr & 0xFF;
      const rotate = ((instr >>> 8) & 0xF) * 2;
      const result = decodeImmOperand(instr & 0xFFF);
      operand2 = result.value;
      carryOut = result.carry;
      if (rotate === 0 && s && (opcode === 0 || opcode === 1 || opcode === 2 || opcode === 3 || opcode === 8 || opcode === 9 || opcode === 10 || opcode === 11)) {
        // No shift, S flag set — carry is unaffected
        carryOut = this.regs.flag(Flag.C);
      }
    } else {
      // Register operand with shift
      const rm = instr & 0xF;
      const shiftType = ((instr >>> 5) & 3) as ShiftType;
      const shiftImm = (instr >>> 7) & 0x1F;
      const regShift = (instr >>> 4) & 1;

      if (regShift) {
        // Shift amount in register
        const rs = (instr >>> 8) & 0xF;
        const result = shiftRegister(shiftType, this.regs.get(rm), this.regs, rs, this.regs.flag(Flag.C));
        operand2 = result.value;
        carryOut = result.carry;
        // RS shift takes an extra cycle
        this.cycles += 1;
      } else {
        // Immediate shift amount
        const result = shiftImmediate(shiftType, this.regs.get(rm), shiftImm, this.regs.flag(Flag.C));
        operand2 = result.value;
        carryOut = result.carry;
      }
    }

    const op1 = this.regs.get(rn);
    let result: number = 0;
    let updateFlags = s;

    switch (opcode) {
      case 0x0: // AND
        result = (op1 & operand2) >>> 0;
        this.regs.set(rd, result);
        if (s) this.updateLogicFlags(result, carryOut!);
        break;

      case 0x1: // EOR
        result = (op1 ^ operand2) >>> 0;
        this.regs.set(rd, result);
        if (s) this.updateLogicFlags(result, carryOut!);
        break;

      case 0x2: // SUB
        result = (op1 - operand2) >>> 0;
        this.regs.set(rd, result);
        if (s) this.updateArithmeticFlags(op1, operand2, result, false);
        break;

      case 0x3: // RSB
        result = (operand2 - op1) >>> 0;
        this.regs.set(rd, result);
        if (s) this.updateArithmeticFlags(operand2, op1, result, false);
        break;

      case 0x4: // ADD
        result = (op1 + operand2) >>> 0;
        this.regs.set(rd, result);
        if (s) this.updateArithmeticFlags(op1, operand2, result, true);
        break;

      case 0x5: // ADC
        result = (op1 + operand2 + (this.regs.flag(Flag.C) ? 1 : 0)) >>> 0;
        this.regs.set(rd, result);
        if (s) this.updateArithmeticFlags(op1, operand2 + (this.regs.flag(Flag.C) ? 1 : 0), result, true);
        break;

      case 0x6: // SBC
        result = (op1 - operand2 - (this.regs.flag(Flag.C) ? 0 : 1)) >>> 0;
        this.regs.set(rd, result);
        if (s) this.updateArithmeticFlags(op1, operand2 + (this.regs.flag(Flag.C) ? 0 : 1), result, false);
        break;

      case 0x7: // RSC
        result = (operand2 - op1 - (this.regs.flag(Flag.C) ? 0 : 1)) >>> 0;
        this.regs.set(rd, result);
        if (s) this.updateArithmeticFlags(operand2, op1 + (this.regs.flag(Flag.C) ? 0 : 1), result, false);
        break;

      case 0x8: // TST
        result = (op1 & operand2) >>> 0;
        this.updateLogicFlags(result, carryOut!);
        break;

      case 0x9: // TEQ
        result = (op1 ^ operand2) >>> 0;
        this.updateLogicFlags(result, carryOut!);
        break;

      case 0xA: // CMP
        result = (op1 - operand2) >>> 0;
        this.updateArithmeticFlags(op1, operand2, result, false);
        break;

      case 0xB: // CMN
        result = (op1 + operand2) >>> 0;
        this.updateArithmeticFlags(op1, operand2, result, true);
        break;

      case 0xC: // ORR
        result = (op1 | operand2) >>> 0;
        this.regs.set(rd, result);
        if (s) this.updateLogicFlags(result, carryOut!);
        break;

      case 0xD: // MOV
        result = operand2 >>> 0;
        this.regs.set(rd, result);
        if (s) this.updateLogicFlags(result, carryOut!);
        break;

      case 0xE: // BIC
        result = (op1 & ~operand2) >>> 0;
        this.regs.set(rd, result);
        if (s) this.updateLogicFlags(result, carryOut!);
        break;

      case 0xF: // MVN
        result = (~operand2) >>> 0;
        this.regs.set(rd, result);
        if (s) this.updateLogicFlags(result, carryOut!);
        break;
    }

    // If Rd is R15 and S is set, restore CPSR from SPSR
    if (rd === 15 && s) {
      if (this.regs.mode !== Mode.User) {
        this.regs.cpsr = this.regs.spsr;
      }
    }

    this.regs.pc += 4;
    this.cycles = 1; // Base cycle count
  }

  // =====================================================================
  // Multiply Instructions
  // =====================================================================

  private executeMultiply(instr: number): void {
    const rd = (instr >>> 16) & 0xF;
    const rn = (instr >>> 12) & 0xF;
    const rs = (instr >>> 8) & 0xF;
    const rm = instr & 0xF;
    const s = (instr >>> 20) & 1;

    const op1 = this.regs.get(rm);
    const op2 = this.regs.get(rs);
    let result = (op1 * op2) >>> 0;

    if (instr & (1 << 21)) {
      // MLA: multiply-accumulate
      result = (result + this.regs.get(rn)) >>> 0;
    }

    this.regs.set(rd, result);

    if (s) {
      this.regs.setFlag(Flag.N, (result >>> 31) === 1);
      this.regs.setFlag(Flag.Z, result === 0);
      // C flag is set to meaningless value (we'll leave it)
      // V flag is unaffected
    }

    // Multiply takes m internal cycles (based on operand)
    this.cycles = 1 + this.multiplyCycles(op2);
    this.regs.pc += 4;
  }

  private executeMultiplyLong(instr: number): void {
    const rdHi = (instr >>> 16) & 0xF;
    const rdLo = (instr >>> 12) & 0xF;
    const rs = (instr >>> 8) & 0xF;
    const rm = instr & 0xF;
    const s = (instr >>> 20) & 1;
    const acc = (instr >>> 21) & 1; // MLA SMLAL/UMLAL
    const unsigned = (instr >>> 22) & 1;

    const op1 = this.regs.get(rm);
    const op2 = this.regs.get(rs);

    let result: number;
    if (unsigned) {
      // UMULL / UMLAL
      const full = (op1 >>> 0) * (op2 >>> 0);
      if (acc) {
        const existing = (this.regs.get(rdHi) << 32) | (this.regs.get(rdLo) >>> 0);
        result = (existing + full) >>> 0; // Simplified — needs 64-bit
      } else {
        result = full;
      }
    } else {
      // SMULL / SMLAL
      const signed1 = op1 | 0;
      const signed2 = op2 | 0;
      const full = signed1 * signed2;
      if (acc) {
        const existing = (this.regs.get(rdHi) << 32) | (this.regs.get(rdLo) >>> 0);
        result = (existing + full) >>> 0;
      } else {
        result = full;
      }
    }

    this.regs.set(rdLo, result & 0xFFFFFFFF);
    this.regs.set(rdHi, (result >>> 0) / 0x100000000); // Simplified

    if (s) {
      this.regs.setFlag(Flag.N, (result < 0));
      this.regs.setFlag(Flag.Z, result === 0);
    }

    this.cycles = 1 + this.multiplyCycles(op2) + (acc ? 1 : 0);
    this.regs.pc += 4;
  }

  private executeSwap(instr: number): void {
    const rn = (instr >>> 16) & 0xF;
    const rd = (instr >>> 12) & 0xF;
    const rm = instr & 0xF;
    const byte = (instr >>> 22) & 1;

    const addr = this.regs.get(rn);

    if (byte) {
      const val = this.mmu.read8(addr);
      this.mmu.write8(addr, this.regs.get(rm) & 0xFF);
      this.regs.set(rd, val);
    } else {
      const val = this.mmu.read32(addr & ~3);
      this.mmu.write32(addr & ~3, this.regs.get(rm));
      this.regs.set(rd, val);
    }

    this.cycles = 2;
    this.regs.pc += 4;
  }

  private multiplyCycles(op2: number): number {
    // Count leading zeros or ones to determine multiply cycles
    // ARM7TDMI: 1 + m cycles where m depends on operand
    const val = op2 >>> 0;
    if ((val & 0xFFFFFF00) === 0 || (val & 0xFFFFFF00) === 0xFFFFFF00) return 1;
    if ((val & 0xFFFF0000) === 0 || (val & 0xFFFF0000) === 0xFFFF0000) return 2;
    if ((val & 0xFF000000) === 0 || (val & 0xFF000000) === 0xFF000000) return 3;
    return 4;
  }

  // =====================================================================
  // Branch Instructions
  // =====================================================================

  private executeBranch(instr: number): void {
    const link = (instr >>> 24) & 1;
    const offset = instr & 0xFFFFFF;

    // Sign-extend 24-bit offset
    const signedOffset = (offset << 8) >> 8;
    const shiftedOffset = signedOffset << 2; // Word offset

    if (link) {
      // BL: save return address
      this.regs.lr = (this.regs.pc - 4) >>> 0; // Return to instruction after this one
    }

    this.regs.pc = (this.regs.pc + shiftedOffset) >>> 0;
    this.flushPipeline();
    this.cycles = 3; // Branch takes 3 cycles (pipeline refill)
  }

  private executeBX(instr: number): void {
    const rm = instr & 0xF;
    const target = this.regs.get(rm);

    if (target & 1) {
      // Thumb mode
      this.regs.thumb = true;
      this.regs.pc = (target & ~1) >>> 0;
    } else {
      // ARM mode
      this.regs.thumb = false;
      this.regs.pc = (target & ~3) >>> 0;
    }

    this.flushPipeline();
    this.cycles = 3;
  }

  // =====================================================================
  // Load/Store Instructions
  // =====================================================================

  private executeLoadStore(instr: number): void {
    const imm = (instr >>> 25) & 1;
    const pre = (instr >>> 24) & 1;
    const up = (instr >>> 23) & 1;
    const byte = (instr >>> 22) & 1;
    const writeback = (instr >>> 21) & 1;
    const load = (instr >>> 20) & 1;
    const rn = (instr >>> 16) & 0xF;
    const rd = (instr >>> 12) & 0xF;

    let offset: number;

    if (imm === 0) {
      // Immediate offset
      offset = instr & 0xFFF;
    } else {
      // Register offset with shift
      const rm = instr & 0xF;
      const shiftType = ((instr >>> 5) & 3) as ShiftType;
      const shiftAmt = (instr >>> 7) & 0x1F;
      const result = shiftImmediate(shiftType, this.regs.get(rm), shiftAmt, this.regs.flag(Flag.C));
      offset = result.value;
    }

    let addr = this.regs.get(rn);

    if (!up) offset = -offset;

    if (pre) {
      addr = (addr + offset) >>> 0;
    }

    if (load) {
      if (byte) {
        this.regs.set(rd, this.mmu.read8(addr));
      } else {
        this.regs.set(rd, this.mmu.read32(addr & ~3));
      }
    } else {
      if (byte) {
        this.mmu.write8(addr, this.regs.get(rd) & 0xFF);
      } else {
        this.mmu.write32(addr & ~3, this.regs.get(rd));
      }
    }

    // Writeback
    if (writeback || !pre) {
      if (pre) {
        this.regs.set(rn, addr);
      } else {
        this.regs.set(rn, (this.regs.get(rn) + offset) >>> 0);
      }
    }

    this.cycles = 2; // Load/store takes 2 cycles minimum
    this.regs.pc += 4;
  }

  private executeLoadStoreMultiple(instr: number): void {
    const pre = (instr >>> 24) & 1;
    const up = (instr >>> 23) & 1;
    const s = (instr >>> 22) & 1; // PSR force / user bank transfer
    const writeback = (instr >>> 21) & 1;
    const load = (instr >>> 20) & 1;
    const rn = (instr >>> 16) & 0xF;
    const regList = instr & 0xFFFF;

    let addr = this.regs.get(rn);
    const baseAddr = addr;

    // Count registers
    let count = 0;
    for (let i = 0; i < 16; i++) {
      if (regList & (1 << i)) count++;
    }

    // Calculate start address
    if (!up) {
      // Decrement: start at base - (count * 4) + 4 (pre) or base - (count * 4) (post)
      addr = (addr - count * 4 + (pre ? 4 : 0)) >>> 0;
    } else if (!pre) {
      // Increment after: first address is base
      addr = baseAddr;
    }
    // If increment before, first address is base + 4

    if (up && pre) addr = (addr + 4) >>> 0;

    for (let i = 0; i < 16; i++) {
      if (regList & (1 << i)) {
        if (load) {
          this.regs.set(i, this.mmu.read32(addr & ~3));
        } else {
          this.mmu.write32(addr & ~3, this.regs.get(i));
        }
        addr = (addr + 4) >>> 0;
      }
    }

    // Writeback
    if (writeback) {
      if (up) {
        this.regs.set(rn, (baseAddr + count * 4) >>> 0);
      } else {
        this.regs.set(rn, (baseAddr - count * 4) >>> 0);
      }
    }

    this.cycles = 1 + count;
    this.regs.pc += 4;
  }

  // =====================================================================
  // PSR Transfer
  // =====================================================================

  private executePSRTransfer(instr: number): void {
    const psr = (instr >>> 22) & 1; // 0 = CPSR, 1 = SPSR
    const op = (instr >>> 21) & 1;  // 0 = MRS, 1 = MSR

    if (op === 0) {
      // MRS: read PSR into register
      const rd = (instr >>> 12) & 0xF;
      if (psr) {
        this.regs.set(rd, this.regs.spsr);
      } else {
        this.regs.set(rd, this.regs.cpsr);
      }
    } else {
      // MSR: write PSR from value
      const fields = (instr >>> 16) & 0xF; // Which fields to update
      const imm = (instr >>> 25) & 1;

      let val: number;
      if (imm) {
        const result = decodeImmOperand(instr & 0xFFF);
        val = result.value;
      } else {
        val = this.regs.get(instr & 0xF);
      }

      // Mask: only update specified fields
      // c = control (bits 0-7), x = extension (bits 8-15), s = status (bits 16-23), f = flags (bits 24-31)
      let mask = 0;
      if (fields & 1) mask |= 0xFF;       // c
      if (fields & 2) mask |= 0xFF00;     // x
      if (fields & 4) mask |= 0xFF0000;   // s
      if (fields & 8) mask |= 0xFF000000; // f

      if (psr) {
        this.regs.spsr = (this.regs.spsr & ~mask) | (val & mask);
      } else {
        this.regs.cpsr = (this.regs.cpsr & ~mask) | (val & mask);
      }
    }

    this.cycles = 1;
    this.regs.pc += 4;
  }

  // =====================================================================
  // Software Interrupt
  // =====================================================================

  private executeSWI(instr: number): void {
    const swiNumber = instr & 0xFFFFFF;
    // Save return address and enter SVC mode
    this.regs.enterException(Mode.Svc, this.regs.pc - 4, false);
    this.regs.thumb = false;
    this.regs.pc = 0x00000008;
    this.flushPipeline();
    this.cycles = 3;
  }

  // =====================================================================
  // Undefined Instruction
  // =====================================================================

  private executeUndefined(): void {
    this.regs.enterException(Mode.Und, this.regs.pc - 4, false);
    this.regs.thumb = false;
    this.regs.pc = 0x00000004;
    this.flushPipeline();
    this.cycles = 3;
  }

  // =====================================================================
  // Thumb Instruction Execution
  // =====================================================================

  private executeThumb(instr: number): void {
    const op = (instr >>> 12) & 0xF;

    if (op === 0xF) {
      // Software interrupt
      this.executeThumbSWI(instr);
      return;
    }

    const opHigh = (instr >>> 10) & 0x3F;

    if (opHigh === 0b010000) {
      // ALU operations
      this.executeThumbALU(instr);
    } else if (opHigh === 0b010001) {
      // High register operations / BX
      this.executeThumbHighReg(instr);
    } else if (opHigh === 0b000000) {
      // Move shifted register
      this.executeThumbShift(instr);
    } else if (opHigh === 0b000001) {
      // Move/compare/add/subtract immediate
      this.executeThumbImm(instr);
    } else if (opHigh === 0b000100) {
      // Load from literal pool (LDR Rd, [PC, #imm])
      this.executeThumbLoadLiteral(instr);
    } else if (opHigh === 0b000101 || (opHigh >= 0b000110 && opHigh <= 0b000111)) {
      // Load/Store register offset
      this.executeThumbLoadStore(instr);
    } else if (opHigh >= 0b001000 && opHigh <= 0b001011) {
      // Load/Store sign-extended byte/halfword
      this.executeThumbLoadStoreSign(instr);
    } else if (opHigh >= 0b001100 && opHigh <= 0b001111) {
      // Load/Store immediate offset
      this.executeThumbLoadStoreImm(instr);
    } else if (opHigh >= 0b010010 && opHigh <= 0b010011) {
      // Load/Store to/from stack
      this.executeThumbStack(instr);
    } else if (opHigh === 0b010100 || opHigh === 0b010101) {
      // Add offset to stack pointer / push-pop
      this.executeThumbSPAdd(instr);
    } else if (opHigh === 0b010110 || opHigh === 0b010111) {
      // Push/Pop
      this.executeThumbPushPop(instr);
    } else if (opHigh >= 0b011000 && opHigh <= 0b011111) {
      // Load/Store multiple
      this.executeThumbLoadStoreMultiple(instr);
    } else if (opHigh >= 0b100000 && opHigh <= 0b100111) {
      // Conditional branch
      this.executeThumbBranchCond(instr);
    } else if (opHigh === 0b101000) {
      // Unconditional branch
      this.executeThumbBranch(instr);
    } else if (opHigh >= 0b101001 && opHigh <= 0b101111) {
      // Long branch with link
      this.executeThumbLongBranch(instr);
    } else {
      // Undefined Thumb instruction
      this.executeUndefined();
    }
  }

  private executeThumbShift(instr: number): void {
    const op = (instr >>> 11) & 0x3;
    const rs = (instr >>> 3) & 0x7;
    const rd = instr & 0x7;
    const offset = (instr >>> 6) & 0x1F;

    const val = this.regs.get(rs);
    let result: number;
    let carry: boolean;

    switch (op) {
      case 0: { // LSL
        const r = shiftImmediate(ShiftType.LSL, val, offset, this.regs.flag(Flag.C));
        result = r.value;
        carry = r.carry;
        break;
      }
      case 1: { // LSR
        const r = shiftImmediate(ShiftType.LSR, val, offset || 32, this.regs.flag(Flag.C));
        result = r.value;
        carry = r.carry;
        break;
      }
      case 2: { // ASR
        const r = shiftImmediate(ShiftType.ASR, val, offset || 32, this.regs.flag(Flag.C));
        result = r.value;
        carry = r.carry;
        break;
      }
      default:
        result = val;
        carry = this.regs.flag(Flag.C);
    }

    this.regs.set(rd, result);
    this.regs.setFlag(Flag.N, (result >>> 31) === 1);
    this.regs.setFlag(Flag.Z, result === 0);
    this.regs.setFlag(Flag.C, carry);
    this.regs.pc += 2;
    this.cycles = 1;
  }

  private executeThumbImm(instr: number): void {
    const op = (instr >>> 11) & 0x3;
    const rd = (instr >>> 8) & 0x7;
    const offset = instr & 0xFF;

    const val = this.regs.get(rd);

    switch (op) {
      case 0: // MOV
        this.regs.set(rd, offset);
        this.regs.setFlag(Flag.N, false);
        this.regs.setFlag(Flag.Z, offset === 0);
        break;
      case 1: { // CMP
        const result = (val - offset) >>> 0;
        this.updateArithmeticFlags(val, offset, result, false);
        break;
      }
      case 2: // ADD
        this.regs.set(rd, (val + offset) >>> 0);
        this.updateArithmeticFlags(val, offset, (val + offset) >>> 0, true);
        break;
      case 3: // SUB
        this.regs.set(rd, (val - offset) >>> 0);
        this.updateArithmeticFlags(val, offset, (val - offset) >>> 0, false);
        break;
    }

    this.regs.pc += 2;
    this.cycles = 1;
  }

  private executeThumbALU(instr: number): void {
    const op = (instr >>> 6) & 0xF;
    const rs = (instr >>> 3) & 0x7;
    const rd = instr & 0x7;

    const op1 = this.regs.get(rd);
    const op2 = this.regs.get(rs);
    let result: number;

    switch (op) {
      case 0: // AND
        result = (op1 & op2) >>> 0;
        this.regs.set(rd, result);
        this.updateLogicFlags(result, this.regs.flag(Flag.C));
        break;
      case 1: // EOR
        result = (op1 ^ op2) >>> 0;
        this.regs.set(rd, result);
        this.updateLogicFlags(result, this.regs.flag(Flag.C));
        break;
      case 2: { // LSL
        const r = shiftImmediate(ShiftType.LSL, op1, op2 & 0xFF, this.regs.flag(Flag.C));
        result = r.value;
        this.regs.set(rd, result);
        this.updateLogicFlags(result, r.carry);
        break;
      }
      case 3: { // LSR
        const r = shiftImmediate(ShiftType.LSR, op1, op2 & 0xFF, this.regs.flag(Flag.C));
        result = r.value;
        this.regs.set(rd, result);
        this.updateLogicFlags(result, r.carry);
        break;
      }
      case 4: { // ASR
        const r = shiftImmediate(ShiftType.ASR, op1, op2 & 0xFF, this.regs.flag(Flag.C));
        result = r.value;
        this.regs.set(rd, result);
        this.updateLogicFlags(result, r.carry);
        break;
      }
      case 5: { // ADC
        const c = this.regs.flag(Flag.C) ? 1 : 0;
        result = (op1 + op2 + c) >>> 0;
        this.regs.set(rd, result);
        this.updateArithmeticFlags(op1, op2 + c, result, true);
        break;
      }
      case 6: { // SBC
        const c = this.regs.flag(Flag.C) ? 0 : 1;
        result = (op1 - op2 - c) >>> 0;
        this.regs.set(rd, result);
        this.updateArithmeticFlags(op1, op2 + c, result, false);
        break;
      }
      case 7: { // ROR
        const r = shiftImmediate(ShiftType.ROR, op1, op2 & 0xFF, this.regs.flag(Flag.C));
        result = r.value;
        this.regs.set(rd, result);
        this.updateLogicFlags(result, r.carry);
        break;
      }
      case 8: // TST
        result = (op1 & op2) >>> 0;
        this.updateLogicFlags(result, this.regs.flag(Flag.C));
        break;
      case 9: // NEG
        result = (-op2) >>> 0;
        this.regs.set(rd, result);
        this.updateArithmeticFlags(0, op2, result, false);
        break;
      case 10: // CMP
        result = (op1 - op2) >>> 0;
        this.updateArithmeticFlags(op1, op2, result, false);
        break;
      case 11: // CMN
        result = (op1 + op2) >>> 0;
        this.updateArithmeticFlags(op1, op2, result, true);
        break;
      case 12: // ORR
        result = (op1 | op2) >>> 0;
        this.regs.set(rd, result);
        this.updateLogicFlags(result, this.regs.flag(Flag.C));
        break;
      case 13: // MUL
        result = (op1 * op2) >>> 0;
        this.regs.set(rd, result);
        this.updateLogicFlags(result, false);
        break;
      case 14: // BIC
        result = (op1 & ~op2) >>> 0;
        this.regs.set(rd, result);
        this.updateLogicFlags(result, this.regs.flag(Flag.C));
        break;
      case 15: // MVN
        result = (~op2) >>> 0;
        this.regs.set(rd, result);
        this.updateLogicFlags(result, this.regs.flag(Flag.C));
        break;
    }

    this.regs.pc += 2;
    this.cycles = 1;
  }

  private executeThumbHighReg(instr: number): void {
    const op = (instr >>> 8) & 0x3;
    const rs = (instr >>> 3) & 0x7;
    const rd = instr & 0x7;
    const h1 = (instr >>> 7) & 1;
    const h2 = (instr >>> 6) & 1;

    const fullRd = rd | (h1 << 3);
    const fullRs = rs | (h2 << 3);

    switch (op) {
      case 0: // ADD
        this.regs.set(fullRd, (this.regs.get(fullRd) + this.regs.get(fullRs)) >>> 0);
        break;
      case 1: // CMP
        this.updateArithmeticFlags(
          this.regs.get(fullRd),
          this.regs.get(fullRs),
          (this.regs.get(fullRd) - this.regs.get(fullRs)) >>> 0,
          false
        );
        break;
      case 2: // MOV
        this.regs.set(fullRd, this.regs.get(fullRs));
        break;
      case 3: // BX
        const target = this.regs.get(fullRs);
        if (target & 1) {
          this.regs.thumb = true;
          this.regs.pc = (target & ~1) >>> 0;
        } else {
          this.regs.thumb = false;
          this.regs.pc = (target & ~3) >>> 0;
        }
        this.flushPipeline();
        this.cycles = 3;
        return;
    }

    this.regs.pc += 2;
    this.cycles = 1;
  }

  private executeThumbLoadLiteral(instr: number): void {
    const rd = (instr >>> 8) & 0x7;
    const imm = (instr & 0xFF) << 2;
    const addr = ((this.regs.pc + 4) & ~2) + imm; // Word-aligned PC + offset
    this.regs.set(rd, this.mmu.read32(addr));
    this.regs.pc += 2;
    this.cycles = 2;
  }

  private executeThumbLoadStoreImm(instr: number): void {
    const byte = (instr >>> 12) & 1;
    const load = (instr >>> 11) & 1;
    const offset = (instr >>> 6) & 0x1F;
    const rb = (instr >>> 3) & 0x7;
    const rd = instr & 0x7;

    const addr = this.regs.get(rb);
    const finalAddr = byte ? addr + offset : addr + (offset << 2);

    if (load) {
      this.regs.set(rd, byte ? this.mmu.read8(finalAddr) : this.mmu.read32(finalAddr & ~3));
    } else {
      if (byte) {
        this.mmu.write8(finalAddr, this.regs.get(rd) & 0xFF);
      } else {
        this.mmu.write32(finalAddr & ~3, this.regs.get(rd));
      }
    }

    this.regs.pc += 2;
    this.cycles = 2;
  }

  private executeThumbLoadStore(instr: number): void {
    const load = (instr >>> 11) & 1;
    const byte = (instr >>> 10) & 1;
    const ro = (instr >>> 6) & 0x7;
    const rb = (instr >>> 3) & 0x7;
    const rd = instr & 0x7;

    const addr = (this.regs.get(rb) + this.regs.get(ro)) >>> 0;

    if (load) {
      this.regs.set(rd, byte ? this.mmu.read8(addr) : this.mmu.read32(addr & ~3));
    } else {
      if (byte) {
        this.mmu.write8(addr, this.regs.get(rd) & 0xFF);
      } else {
        this.mmu.write32(addr & ~3, this.regs.get(rd));
      }
    }

    this.regs.pc += 2;
    this.cycles = 2;
  }

  private executeThumbLoadStoreSign(instr: number): void {
    const h = (instr >>> 11) & 1;
    const sign = (instr >>> 10) & 1;
    const ro = (instr >>> 6) & 0x7;
    const rb = (instr >>> 3) & 0x7;
    const rd = instr & 0x7;

    const addr = (this.regs.get(rb) + this.regs.get(ro)) >>> 0;

    if (h) {
      // Halfword
      const val = this.mmu.read16(addr & ~1);
      this.regs.set(rd, sign && (val & 0x8000) ? (val | 0xFFFF0000) >>> 0 : val);
    } else {
      // Byte
      const val = this.mmu.read8(addr);
      this.regs.set(rd, sign && (val & 0x80) ? (val | 0xFFFFFF00) >>> 0 : val);
    }

    this.regs.pc += 2;
    this.cycles = 2;
  }

  private executeThumbStack(instr: number): void {
    const load = (instr >>> 11) & 1;
    const rb = (instr >>> 8) & 0x7;
    const imm = (instr & 0xFF) << 2;
    const rd = (instr >>> 8) & 0x7;

    const addr = (this.regs.get(rb) + imm) >>> 0;

    if (load) {
      this.regs.set(rd, this.mmu.read32(addr & ~3));
    } else {
      this.mmu.write32(addr & ~3, this.regs.get(rd));
    }

    this.regs.pc += 2;
    this.cycles = 2;
  }

  private executeThumbSPAdd(instr: number): void {
    const sign = (instr >>> 7) & 1;
    const imm = (instr & 0x7F) << 2;

    if (sign) {
      this.regs.sp = (this.regs.sp - imm) >>> 0;
    } else {
      this.regs.sp = (this.regs.sp + imm) >>> 0;
    }

    this.regs.pc += 2;
    this.cycles = 1;
  }

  private executeThumbPushPop(instr: number): void {
    const pop = (instr >>> 11) & 1;
    const pcLr = (instr >>> 8) & 1;
    const regList = instr & 0xFF;

    if (pop) {
      // POP
      let addr = this.regs.sp;
      for (let i = 0; i < 8; i++) {
        if (regList & (1 << i)) {
          this.regs.set(i, this.mmu.read32(addr & ~3));
          addr = (addr + 4) >>> 0;
        }
      }
      if (pcLr) {
        const val = this.mmu.read32(addr & ~3);
        this.regs.pc = (val & ~1) >>> 0;
        this.regs.thumb = (val & 1) === 1;
        addr = (addr + 4) >>> 0;
        this.flushPipeline();
      }
      this.regs.sp = addr;
    } else {
      // PUSH
      let addr = this.regs.sp;
      let count = 0;
      for (let i = 0; i < 8; i++) {
        if (regList & (1 << i)) count++;
      }
      if (pcLr) count++;
      addr = (addr - count * 4) >>> 0;
      this.regs.sp = addr;

      for (let i = 0; i < 8; i++) {
        if (regList & (1 << i)) {
          this.mmu.write32(addr & ~3, this.regs.get(i));
          addr = (addr + 4) >>> 0;
        }
      }
      if (pcLr) {
        this.mmu.write32(addr & ~3, this.regs.lr);
      }
    }

    this.regs.pc += 2;
    this.cycles = 1 + (pop ? (countBits(regList) + (pcLr ? 1 : 0)) : countBits(regList) + (pcLr ? 1 : 0));
  }

  private executeThumbLoadStoreMultiple(instr: number): void {
    const load = (instr >>> 11) & 1;
    const rb = (instr >>> 8) & 0x7;
    const regList = instr & 0xFF;

    let addr = this.regs.get(rb);

    for (let i = 0; i < 8; i++) {
      if (regList & (1 << i)) {
        if (load) {
          this.regs.set(i, this.mmu.read32(addr & ~3));
        } else {
          this.mmu.write32(addr & ~3, this.regs.get(i));
        }
        addr = (addr + 4) >>> 0;
      }
    }

    if (load && (regList & (1 << rb)) === 0) {
      // Writeback if Rb not in list
      this.regs.set(rb, addr);
    } else if (!load) {
      this.regs.set(rb, addr);
    }

    this.regs.pc += 2;
    this.cycles = 1 + countBits(regList);
  }

  private executeThumbBranchCond(instr: number): void {
    const cond = (instr >>> 8) & 0xF;
    const offset = (instr & 0xFF) << 1;
    const signedOffset = (offset << 23) >> 23; // Sign-extend 9-bit

    if (evalCond(cond as Cond, this.regs)) {
      this.regs.pc = (this.regs.pc + 4 + signedOffset) >>> 0;
      this.flushPipeline();
      this.cycles = 3;
    } else {
      this.regs.pc += 2;
      this.cycles = 1;
    }
  }

  private executeThumbBranch(instr: number): void {
    const offset = (instr & 0x7FF) << 1;
    const signedOffset = (offset << 20) >> 20; // Sign-extend 12-bit

    this.regs.pc = (this.regs.pc + 4 + signedOffset) >>> 0;
    this.flushPipeline();
    this.cycles = 3;
  }

  private executeThumbLongBranch(instr: number): void {
    const h1 = (instr >>> 11) & 1;
    const offset = instr & 0x7FF;

    if (h1 === 0) {
      // First half of BL: LR = PC + (offset << 12)
      const pc = this.regs.pc + 4;
      this.regs.lr = (pc + (offset << 12)) >>> 0;
      this.regs.pc += 2;
      this.cycles = 1;
    } else {
      // Second half of BL: temp = LR, LR = PC | 1, PC = temp + (offset << 1)
      const temp = this.regs.lr;
      this.regs.lr = (this.regs.pc - 1) | 1; // Return address with Thumb bit
      this.regs.pc = (temp + (offset << 1)) >>> 0;
      this.flushPipeline();
      this.cycles = 3;
    }
  }

  private executeThumbSWI(instr: number): void {
    this.regs.enterException(Mode.Svc, this.regs.pc - 2, false);
    this.regs.thumb = false;
    this.regs.pc = 0x00000008;
    this.flushPipeline();
    this.cycles = 3;
  }

  // =====================================================================
  // Flag Update Helpers
  // =====================================================================

  private updateLogicFlags(result: number, carry: boolean): void {
    this.regs.setFlag(Flag.N, (result >>> 31) === 1);
    this.regs.setFlag(Flag.Z, result === 0);
    this.regs.setFlag(Flag.C, carry);
    // V flag unaffected
  }

  private updateArithmeticFlags(a: number, b: number, result: number, isAddition: boolean): void {
    const a32 = a >>> 0;
    const b32 = b >>> 0;
    const r32 = result >>> 0;

    this.regs.setFlag(Flag.N, (r32 >>> 31) === 1);
    this.regs.setFlag(Flag.Z, r32 === 0);

    if (isAddition) {
      // Carry: result < a (unsigned overflow)
      this.regs.setFlag(Flag.C, r32 < a32);
      // Overflow: sign of a == sign of b, and sign of result != sign of a
      const aSign = (a32 >>> 31) === 1;
      const bSign = (b32 >>> 31) === 1;
      const rSign = (r32 >>> 31) === 1;
      this.regs.setFlag(Flag.V, aSign === bSign && rSign !== aSign);
    } else {
      // Subtraction: carry is NOT borrow (a >= b)
      this.regs.setFlag(Flag.C, a32 >= b32);
      // Overflow: sign of a != sign of b, and sign of result != sign of a
      const aSign = (a32 >>> 31) === 1;
      const bSign = (b32 >>> 31) === 1;
      const rSign = (r32 >>> 31) === 1;
      this.regs.setFlag(Flag.V, aSign !== bSign && rSign !== aSign);
    }
  }
}

function countBits(val: number): number {
  let count = 0;
  for (let i = 0; i < 8; i++) {
    if (val & (1 << i)) count++;
  }
  return count;
}
