interface TickInfo {
  pc: number;
  instruction: number;
  counter: number;
  notes: string[];
}

export default class Chip8 {
  private pc: number;
  private counter: number;
  private stack: number[];
  private v: [
    number, number, number, number, number, number, number, number,
    number, number, number, number, number, number, number, number,
  ];
  private I: number;

  private mem: Uint8Array;

  constructor(rom?: Uint8Array) {
    this.pc = 0x200;
    this.counter = 0;
    this.stack = [];
    this.v = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    this.I = 0;

    this.mem = new Uint8Array(4096);

    if (rom) {
      for (let i = 0; i < rom.byteLength; i++) {
        this.mem[0x200 + i] = rom[i];
      }
    }
  }

  tick(): TickInfo {
    let instruction = (this.mem[this.pc]) << 8 | (this.mem[this.pc + 1]);

    this.counter++;
    this.pc += 2;

    const notes: string[] = [];

    if (instruction === 0x00E0) {
      // Clear display
      notes.push('Display not implemented. Clearing display');
    } else if ((instruction & 0x6000) === 0x6000) {
      const x = (instruction & 0x0F00) >> 16;
      const v = (instruction & 0xFF);
      this.v[x] = v;
    } else {
      notes.push(`Unimplemented instruction!`);
    }

    const debug: TickInfo = {
      pc: this.pc,
      instruction,
      counter: this.counter,
      notes,
    }
    return debug;
  }
}
