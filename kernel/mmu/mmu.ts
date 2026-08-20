/**
 * GBA Memory Management Unit (MMU)
 *
 * The GBA memory map:
 * - 0x00000000-0x0003FFFF: BIOS (16 KB)
 * - 0x02000000-0x0203FFFF: EWRAM (256 KB)
 * - 0x03000000-0x03007FFF: IWRAM (32 KB)
 * - 0x04000000-0x040003FE: I/O registers
 * - 0x05000000-0x050003FF: Palette RAM (1 KB)
 * - 0x06000000-0x06017FFF: VRAM (96 KB)
 * - 0x07000000-0x070003FF: OAM (1 KB)
 * - 0x08000000-0x09FFFFFF: Game Pak ROM (32 MB)
 * - 0x0E000000-0x0E00FFFF: Game Pak SRAM (64 KB)
 *
 * The MMU routes reads/writes to the correct region.
 */

export interface Region {
  name: string;
  base: number;
  size: number;
  read8: (addr: number) => number;
  read16: (addr: number) => number;
  read32: (addr: number) => number;
  write8: (addr: number, val: number) => void;
  write16: (addr: number, val: number) => void;
  write32: (addr: number, val: number) => void;
}

export class MMU {
  private regions: Region[] = [];
  private bios = new Uint8Array(16384);       // 16 KB BIOS
  private ewram = new Uint8Array(262144);      // 256 KB external WRAM
  private iwram = new Uint8Array(32768);       // 32 KB internal WRAM
  private palette = new Uint8Array(1024);      // 1 KB palette RAM
  private vram = new Uint8Array(98304);        // 96 KB VRAM
  private oam = new Uint8Array(1024);          // 1 KB OAM
  private rom = new Uint8Array(0);             // ROM (loaded later)
  private sram = new Uint8Array(65536);        // 64 KB SRAM
  private ioView: DataView;                    // I/O register view

  // I/O register backing (16-bit accessible)
  private ioRegs = new Uint8Array(0x400);

  constructor() {
    this.ioView = new DataView(this.ioRegs.buffer);
    this.setupRegions();
  }

  private setupRegions(): void {
    // EWRAM: 0x02000000-0x0203FFFF
    this.addRegion('EWRAM', 0x02000000, 0x40000, this.ewram);
    // IWRAM: 0x03000000-0x03007FFF
    this.addRegion('IWRAM', 0x03000000, 0x8000, this.iwram);
    // Palette: 0x05000000-0x050003FF
    this.addRegion('PALETTE', 0x05000000, 0x400, this.palette);
    // VRAM: 0x06000000-0x06017FFF
    this.addRegion('VRAM', 0x06000000, 0x18000, this.vram);
    // OAM: 0x07000000-0x070003FF
    this.addRegion('OAM', 0x07000000, 0x400, this.oam);
    // BIOS: 0x00000000-0x0003FFFF
    this.addRegion('BIOS', 0x00000000, 0x40000, this.bios);
  }

  private addRegion(name: string, base: number, size: number, mem: Uint8Array): void {
    const region: Region = {
      name,
      base,
      size,
      read8: (addr) => mem[addr],
      read16: (addr) => {
        return mem[addr] | (mem[addr + 1] << 8);
      },
      read32: (addr) => {
        return mem[addr] | (mem[addr + 1] << 8) | (mem[addr + 2] << 16) | (mem[addr + 3] << 24);
      },
      write8: (addr, val) => { mem[addr] = val & 0xFF; },
      write16: (addr, val) => {
        mem[addr] = val & 0xFF;
        mem[addr + 1] = (val >> 8) & 0xFF;
      },
      write32: (addr, val) => {
        mem[addr] = val & 0xFF;
        mem[addr + 1] = (val >> 8) & 0xFF;
        mem[addr + 2] = (val >> 16) & 0xFF;
        mem[addr + 3] = (val >>> 24) & 0xFF;
      },
    };
    this.regions.push(region);
  }

  /** Load ROM data */
  loadROM(data: Uint8Array): void {
    this.rom = data;
    // Remove existing ROM region if any
    this.regions = this.regions.filter(r => r.name !== 'ROM');
    // Add ROM region (mirrored across 0x08000000-0x0DFFFFFF)
    const romRegion: Region = {
      name: 'ROM',
      base: 0x08000000,
      size: 0x06000000, // 96 MB window (ROM mirrored)
      read8: (addr) => {
        const romAddr = addr % this.rom.length;
        return this.rom[romAddr] ?? 0;
      },
      read16: (addr) => {
        const romAddr = addr % this.rom.length;
        return (this.rom[romAddr] ?? 0) | ((this.rom[romAddr + 1] ?? 0) << 8);
      },
      read32: (addr) => {
        const romAddr = addr % this.rom.length;
        return ((this.rom[romAddr] ?? 0) | ((this.rom[romAddr + 1] ?? 0) << 8) |
                ((this.rom[romAddr + 2] ?? 0) << 16) | ((this.rom[romAddr + 3] ?? 0) << 24));
      },
      write8: () => { /* ROM is read-only */ },
      write16: () => {},
      write32: () => {},
    };
    this.regions.push(romRegion);
  }

  /** Find the region for an address */
  private findRegion(addr: number): Region | null {
    for (const r of this.regions) {
      if (addr >= r.base && addr < r.base + r.size) {
        return r;
      }
    }
    return null;
  }

  /** Read 8-bit value from address */
  read8(addr: number): number {
    addr = addr >>> 0;

    // I/O registers: 0x04000000-0x040003FE
    if (addr >= 0x04000000 && addr < 0x04000400) {
      return this.ioRegs[addr - 0x04000000] ?? 0;
    }

    // SRAM: 0x0E000000-0x0E00FFFF
    if (addr >= 0x0E000000 && addr < 0x0E010000) {
      return this.sram[addr - 0x0E000000];
    }

    const region = this.findRegion(addr);
    if (region) {
      return region.read8(addr - region.base);
    }

    // Open bus: return last read value (simplified to 0 for now)
    return 0;
  }

  /** Read 16-bit value from address (little-endian) */
  read16(addr: number): number {
    addr = addr >>> 0;

    if (addr >= 0x04000000 && addr < 0x04000400) {
      const off = addr - 0x04000000;
      return this.ioRegs[off] | ((this.ioRegs[off + 1] ?? 0) << 8);
    }

    if (addr >= 0x0E000000 && addr < 0x0E010000) {
      const off = addr - 0x0E000000;
      return this.sram[off] | (this.sram[off + 1] << 8);
    }

    const region = this.findRegion(addr);
    if (region) {
      return region.read16(addr - region.base);
    }

    return 0;
  }

  /** Read 32-bit value from address (little-endian) */
  read32(addr: number): number {
    addr = addr >>> 0;

    if (addr >= 0x04000000 && addr < 0x04000400) {
      const off = addr - 0x04000000;
      return (this.ioRegs[off] | ((this.ioRegs[off + 1] ?? 0) << 8) |
              ((this.ioRegs[off + 2] ?? 0) << 16) | ((this.ioRegs[off + 3] ?? 0) << 24));
    }

    if (addr >= 0x0E000000 && addr < 0x0E010000) {
      const off = addr - 0x0E000000;
      return (this.sram[off] | (this.sram[off + 1] << 8) |
              (this.sram[off + 2] << 16) | (this.sram[off + 3] << 24));
    }

    const region = this.findRegion(addr);
    if (region) {
      return region.read32(addr - region.base);
    }

    return 0;
  }

  /** Write 8-bit value to address */
  write8(addr: number, val: number): void {
    addr = addr >>> 0;
    val = val & 0xFF;

    if (addr >= 0x04000000 && addr < 0x04000400) {
      this.ioRegs[addr - 0x04000000] = val;
      return;
    }

    if (addr >= 0x0E000000 && addr < 0x0E010000) {
      this.sram[addr - 0x0E000000] = val;
      return;
    }

    const region = this.findRegion(addr);
    if (region) {
      region.write8(addr - region.base, val);
    }
  }

  /** Write 16-bit value to address (little-endian) */
  write16(addr: number, val: number): void {
    addr = addr >>> 0;
    val = val & 0xFFFF;

    if (addr >= 0x04000000 && addr < 0x04000400) {
      const off = addr - 0x04000000;
      this.ioRegs[off] = val & 0xFF;
      this.ioRegs[off + 1] = (val >> 8) & 0xFF;
      return;
    }

    if (addr >= 0x0E000000 && addr < 0x0E010000) {
      const off = addr - 0x0E000000;
      this.sram[off] = val & 0xFF;
      this.sram[off + 1] = (val >> 8) & 0xFF;
      return;
    }

    const region = this.findRegion(addr);
    if (region) {
      region.write16(addr - region.base, val);
    }
  }

  /** Write 32-bit value to address (little-endian) */
  write32(addr: number, val: number): void {
    addr = addr >>> 0;
    val = val >>> 0;

    if (addr >= 0x04000000 && addr < 0x04000400) {
      const off = addr - 0x04000000;
      this.ioRegs[off] = val & 0xFF;
      this.ioRegs[off + 1] = (val >> 8) & 0xFF;
      this.ioRegs[off + 2] = (val >> 16) & 0xFF;
      this.ioRegs[off + 3] = (val >>> 24) & 0xFF;
      return;
    }

    const region = this.findRegion(addr);
    if (region) {
      region.write32(addr - region.base, val);
    }
  }

  /** Get direct access to VRAM for PPU */
  getVRAM(): Uint8Array {
    return this.vram;
  }

  /** Get direct access to palette RAM for PPU */
  getPalette(): Uint8Array {
    return this.palette;
  }

  /** Get direct access to OAM for PPU */
  getOAM(): Uint8Array {
    return this.oam;
  }

  /** Get I/O register view for PPU/APU/DMA/Timer */
  getIO(): Uint8Array {
    return this.ioRegs;
  }
}
