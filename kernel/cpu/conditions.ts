/**
 * ARM Condition Code Evaluator
 *
 * Every ARM instruction has a 4-bit condition field.
 * The instruction executes only if the condition is met.
 *
 * Conditions reference CPSR flags: N, Z, C, V
 */

import { Registers, Flag } from './registers.js';

export enum Cond {
  EQ = 0x0,  // Z set (Equal)
  NE = 0x1,  // Z clear (Not equal)
  CS = 0x2,  // C set (Carry set / Unsigned higher or same)
  CC = 0x3,  // C clear (Carry clear / Unsigned lower)
  MI = 0x4,  // N set (Negative)
  PL = 0x5,  // N clear (Positive or zero)
  VS = 0x6,  // V set (Overflow)
  VC = 0x7,  // V clear (No overflow)
  HI = 0x8,  // C set AND Z clear (Unsigned higher)
  LS = 0x9,  // C clear OR Z set (Unsigned lower or same)
  GE = 0xA,  // N equals V (Greater or equal)
  LT = 0xB,  // N not equal to V (Less than)
  GT = 0xC,  // Z clear AND N equals V (Greater than)
  LE = 0xD,  // Z set OR N not equal to V (Less than or equal)
  AL = 0xE,  // Always
  NV = 0xF,  // Never (reserved/unpredictable in ARMv4)
}

/** Evaluate a condition code against the current CPU state */
export function evalCond(cond: Cond, regs: Registers): boolean {
  const n = regs.flag(Flag.N);
  const z = regs.flag(Flag.Z);
  const c = regs.flag(Flag.C);
  const v = regs.flag(Flag.V);

  switch (cond) {
    case Cond.EQ: return z;
    case Cond.NE: return !z;
    case Cond.CS: return c;
    case Cond.CC: return !c;
    case Cond.MI: return n;
    case Cond.PL: return !n;
    case Cond.VS: return v;
    case Cond.VC: return !v;
    case Cond.HI: return c && !z;
    case Cond.LS: return !c || z;
    case Cond.GE: return n === v;
    case Cond.LT: return n !== v;
    case Cond.GT: return !z && (n === v);
    case Cond.LE: return z || (n !== v);
    case Cond.AL: return true;
    case Cond.NV: return false;
    default: return true; // Treat reserved as always
  }
}

/** Get condition name for debugging */
export function condName(cond: Cond): string {
  const names = ['EQ', 'NE', 'CS', 'CC', 'MI', 'PL', 'VS', 'VC',
                 'HI', 'LS', 'GE', 'LT', 'GT', 'LE', 'AL', 'NV'];
  return names[cond];
}
