# Spec: ARM7TDTI CPU Core

## ADDED Requirements

### ARM Data Processing Instructions

```gherkin
Scenario: AND register AND executes correctly
  Given a CPU with r0 = 0xFF00FF00 and r1 = 0x0F0F0F0F
  When the instruction "AND r2, r0, r1" executes
  Then r2 equals 0x0F000F00
  And the CPSR flags reflect the result

Scenario: EOR register executes with flag update
  Given a CPU with r0 = 0xFFFFFFFF and r1 = 0x0F0F0F0F
  When the instruction "EOR r2, r0, r1" executes with S flag set
  Then r2 equals 0xF0F0F0F0
  And the CPSR N flag is set

Scenario: Barrel shifter applies LSL correctly
  Given a CPU with r0 = 0x0000000F
  When the instruction "MOV r2, r0, LSL #8" executes
  Then r2 equals 0x00000F00

Scenario: Barrel shifter applies ROR with wrap
  Given a CPU with r0 = 0x80000001
  When the instruction "MOV r2, r0, ROR #1" executes
  Then r2 equals 0xC0000000

Scenario: CMP sets flags for negative result
  Given a CPU with r0 = 5 and r1 = 10
  When the instruction "CMP r0, r1" executes
  Then the CPSR N flag is set
  And the CPSR Z flag is clear
  And the CPSR C flag is clear
```

### ARM Branch Instructions

```gherkin
Scenario: B jumps to immediate offset
  Given a CPU with PC = 0x08000000
  When the instruction "B #0x100" executes
  Then PC equals 0x08000008
  # +8 for pipeline prefetch, +0x100 for branch

Scenario: BL saves return address in LR
  Given a CPU with PC = 0x08000000
  When the instruction "BL #0x100" executes
  Then PC equals 0x08000008
  And LR equals 0x08000004
  # Return address is PC+4 (current instruction + 4)

Scenario: BX branches to address in register
  Given a CPU with r3 = 0x08000100
  When the instruction "BX r3" executes
  Then PC equals 0x08000100
  And the CPU is in ARM mode

Scenario: BX switches to Thumb mode
  Given a CPU with r3 = 0x08000101
  When the instruction "BX r3" executes
  Then PC equals 0x08000100
  And the CPU is in Thumb mode
  And the T flag in CPSR is set
```

### ARM Load/Store Instructions

```gherkin
Scenario: LDR loads word from memory
  Given memory at address 0x02000000 contains 0xDEADBEEF
  And a CPU with r1 = 0x02000000
  When the instruction "LDR r0, [r1]" executes
  Then r0 equals 0xDEADBEEF

Scenario: STR stores word to memory
  Given a CPU with r0 = 0xCAFEBABE and r1 = 0x02000000
  When the instruction "STR r0, [r1]" executes
  Then memory at address 0x02000000 contains 0xCAFEBABE

Scenario: LDRB loads byte from memory
  Given memory at address 0x02000000 contains 0xEF
  And a CPU with r1 = 0x02000000
  When the instruction "LDRB r0, [r1]" executes
  Then r0 equals 0x000000EF

Scenario: LDMIA loads multiple registers
  Given memory at 0x02000000 contains [0x11111111, 0x22222222, 0x33333333]
  And a CPU with r1 = 0x02000000
  When the instruction "LDMIA r1!, {r2, r3, r4}" executes
  Then r2 equals 0x11111111
  And r3 equals 0x22222222
  And r4 equals 0x33333333
  And r1 equals 0x0200000C
```

### ARM Multiply Instructions

```gherkin
Scenario: MUL computes 32-bit product
  Given a CPU with r0 = 100 and r1 = 200
  When the instruction "MUL r2, r0, r1" executes
  Then r2 equals 20000

Scenario: MLA computes multiply-accumulate
  Given a CPU with r0 = 100, r1 = 200, and r3 = 50
  When the instruction "MLA r2, r0, r1, r3" executes
  Then r2 equals 20050
```

### Thumb Instructions

```gherkin
Scenario: Thumb MOV immediate
  Given a CPU in Thumb mode
  When the instruction "MOV r0, #42" executes
  Then r0 equals 42

Scenario: Thumb ADD register
  Given a CPU in Thumb mode with r0 = 10 and r1 = 32
  When the instruction "ADD r2, r0, r1" executes
  Then r2 equals 42

Scenario: Thumb B conditional
  Given a CPU in Thumb mode with Z flag set
  When the instruction "BEQ #0x20" executes
  Then PC advances by 0x22 (pipeline + offset)

Scenario: Thumb BL sequence
  Given a CPU in Thumb mode with PC = 0x08000000
  When the instruction "BL #0x100" executes
  Then PC equals the target address
  And LR contains the return address
```

### Pipeline Behavior

```gherkin
Scenario: Pipeline prefetch on sequential execution
  Given a CPU with PC = 0x08000000
  When one instruction executes
  Then PC advances by 4 (ARM) or 2 (Thumb)
  And the pipeline refetches from the new PC

Scenario: Pipeline refill on branch
  Given a CPU with PC = 0x08000000
  When a branch to 0x08000100 executes
  Then the pipeline flushes
  And the next fetch is from 0x08000100
  And the branch takes 3 cycles (1 fetch + 1 decode + 1 execute for target)

Scenario: PC reads as current instruction + 8 (ARM) or +4 (Thumb)
  Given a CPU in ARM mode with PC = 0x08000000
  When r0 is loaded with the value of PC
  Then r0 equals 0x08000008
```

### Exception Handling

```gherkin
Scenario: Reset exception enters supervisor mode
  When the CPU receives a Reset exception
  Then the CPU enters Supervisor mode
  And I and F flags are set (IRQ/FIQ disabled)
  And PC jumps to 0x00000000

Scenario: IRQ exception enters IRQ mode
  Given a CPU in User mode with I flag clear
  When the CPU receives an IRQ exception
  Then the CPU enters IRQ mode
  And the I flag is set
  And LR_irq contains the return address (PC + 4)
  And PC jumps to 0x00000018

Scenario: SWI enters supervisor mode
  Given a CPU in User mode
  When the instruction "SWI #5" executes
  Then the CPU enters Supervisor mode
  And LR_svc contains the return address
  And PC jumps to 0x00000008

Scenario: Return from exception restores CPSR
  Given a CPU in IRQ mode with SPSR_irq = 0x00000010 (User mode)
  And LR_irq = 0x08000010
  When the instruction "SUBS PC, LR, #4" executes
  Then the CPU returns to User mode
  And PC equals 0x0800000C
  And CPSR is restored from SPSR_irq
```

### Condition Codes

```gherkin
Scenario: EQ condition passes when Z is set
  Given a CPU with Z flag set
  When the instruction "ADDEQ r0, r1, r2" executes
  Then the instruction executes

Scenario: EQ condition fails when Z is clear
  Given a CPU with Z flag clear
  When the instruction "ADDEQ r0, r1, r2" executes
  Then the instruction is a NOP
  And no registers change

Scenario: AL condition always executes
  Given a CPU with any flag state
  When the instruction "ADDAL r0, r1, r2" executes
  Then the instruction executes
```
