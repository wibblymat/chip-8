interface TickInfo {
  pc: number;
  instruction: number;
  counter: number;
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

    const debug: TickInfo = {
      pc: this.pc,
      instruction,
      counter: this.counter,
    }
    return debug;
  }
}
