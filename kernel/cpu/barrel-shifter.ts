/**
 * ARM Barrel Shifter
 *
 * The barrel shifter operates on the second operand of ARM instructions.
 * It can apply a shift/rotate to a register value or construct a value
 * from an immediate rotation.
 *
 * Shift types:
 * - LSL: Logical Shift Left (fill with zeros)
 * - LSR: Logical Shift Right (fill with zeros)
 * - ASR: Arithmetic Shift Right (fill with sign bit)
 * - ROR: Rotate Right (wrap around)
 * - RRX: Rotate Right with Extend (32-bit rotate through carry)
 *
 * Shift amount can be:
 * - Immediate (0-32)
 * - Register (bottom 8 bits of a register)
 */

import { Registers } from './registers.js';

export enum ShiftType {
  LSL = 0, // Logical Shift Left
  LSR = 1, // Logical Shift Right
  ASR = 2, // Arithmetic Shift Right
  ROR = 3, // Rotate Right
}

export interface ShiftResult {
  value: number;   // Shifted value
  carry: boolean;  // Outgoing carry flag
}

/** Apply a shift operation with an immediate amount */
export function shiftImmediate(
  type: ShiftType,
  value: number,
  amount: number,
  carryIn: boolean
): ShiftResult {
  // Normalize to 32-bit unsigned
  value = value >>> 0;

  if (amount === 0) {
    // No shift — carry is the carry-in (for LSL #0, LSR #0, ASR #0, ROR #0)
    return { value, carry: carryIn };
  }

  switch (type) {
    case ShiftType.LSL:
      return lsl(value, amount, carryIn);
    case ShiftType.LSR:
      return lsr(value, amount, carryIn);
    case ShiftType.ASR:
      return asr(value, amount, carryIn);
    case ShiftType.ROR:
      return ror(value, amount, carryIn);
  }
}

/** Apply a shift operation with amount from a register */
export function shiftRegister(
  type: ShiftType,
  value: number,
  regs: Registers,
  shiftReg: number,
  carryIn: boolean
): ShiftResult {
  const amount = regs.get(shiftReg) & 0xFF; // Only bottom 8 bits
  return shiftImmediate(type, value, amount, carryIn);
}

function lsl(value: number, amount: number, carryIn: boolean): ShiftResult {
  if (amount >= 32) {
    if (amount === 32) {
      // Carry is bit 0 of value
      return { value: 0, carry: (value & 1) === 1 };
    }
    // amount > 32: result is 0, carry is 0
    return { value: 0, carry: false };
  }

  const result = (value << amount) >>> 0;
  // Carry is the last bit shifted out
  const carryBit = (value >>> (32 - amount)) & 1;
  return { value: result, carry: carryBit === 1 };
}

function lsr(value: number, amount: number, carryIn: boolean): ShiftResult {
  if (amount >= 32) {
    if (amount === 32) {
      // Carry is bit 31 of value
      return { value: 0, carry: (value >>> 31) === 1 };
    }
    return { value: 0, carry: false };
  }

  const result = value >>> amount;
  // Carry is the last bit shifted out (bit amount-1)
  const carryBit = (value >>> (amount - 1)) & 1;
  return { value: result, carry: carryBit === 1 };
}

function asr(value: number, amount: number, carryIn: boolean): ShiftResult {
  // Treat as signed for sign extension
  const signed = value | 0;

  if (amount >= 32) {
    // All bits become the sign bit
    const signBit = (value >>> 31) & 1;
    const result = signBit ? 0xFFFFFFFF : 0;
    return { value: result >>> 0, carry: signBit === 1 };
  }

  const result = (signed >> amount) >>> 0;
  const carryBit = (value >>> (amount - 1)) & 1;
  return { value: result, carry: carryBit === 1 };
}

function ror(value: number, amount: number, carryIn: boolean): ShiftResult {
  const amt = amount % 32;
  if (amt === 0) {
    // ROR #0 is actually RRX (rotate right through carry)
    const carryBit = (value & 1) === 1;
    const result = ((carryIn ? 1 : 0) << 31) | (value >>> 1);
    return { value: result >>> 0, carry: carryBit };
  }

  const result = ((value >>> amt) | (value << (32 - amt))) >>> 0;
  const carryBit = (value >>> (amt - 1)) & 1;
  return { value: result, carry: carryBit === 1 };
}

/** Decode the 12-bit immediate field in data processing instructions */
export function decodeImmOperand(imm12: number): { value: number; carry: boolean } {
  const rotate = ((imm12 >> 8) & 0xF) * 2; // Rotate amount (doubled)
  const imm = imm12 & 0xFF;                // 8-bit immediate

  if (rotate === 0) {
    return { value: imm, carry: false };
  }

  // Rotate right by rotate amount
  const result = ((imm >>> rotate) | (imm << (32 - rotate))) >>> 0;
  const carryBit = (imm >>> (rotate - 1)) & 1;
  return { value: result, carry: carryBit === 1 };
}

/** Construct an immediate value from 8-bit value and 4-bit rotate (for MOV etc) */
export function constructImm(imm8: number, rotate: number): number {
  const amt = rotate * 2;
  if (amt === 0) return imm8;
  return ((imm8 >>> amt) | (imm8 << (32 - amt))) >>> 0;
}
