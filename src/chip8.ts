import chars from "./chars";
import { hex } from "./util";

export interface TickInfo {
  pc: number;
  instruction: number;
  counter: number;
  notes: string[];
  fault: boolean;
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
  private display: Uint8Array;

  private delayStart: number;
  private soundStart: number;

  private dtInit = 0;
  private stInit = 0;

  constructor(rom?: Uint8Array) {
    this.pc = 0x200;
    this.counter = 0;
    this.stack = [];
    this.v = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    this.I = 0;

    this.delayStart = 0;
    this.soundStart = 0;

    this.mem = new Uint8Array(4096);
    this.display = new Uint8Array(8 * 32); // 64 * 32 pixels, but you get 8 pixels per byte

    for (let i = 0; i < chars.length; i++) {
      this.mem[i] = chars[i];
    }

    if (rom) {
      for (let i = 0; i < rom.length; i++) {
        this.mem[0x200 + i] = rom[i];
      }
    }
  }

  get screen() {
    return this.display;
  }

  get dt() {
    // Work out delay timer value
    if (this.dtInit === 0) {
      // Delay timer not running
      return 0;
    }
    const time = (performance.now() - this.delayStart) / 1000;
    const ticks = Math.floor(60 * time); // How many ticks have passed since the timer started
    const value = this.dtInit - ticks;

    if (value <= 0) {
      this.dtInit = 0;
      return 0;
    }
    return value & 0xFF;
  }

  set dt(value: number) {
    this.delayStart = performance.now();
    this.dtInit = value;
  }

  tick(): TickInfo {
    const instruction = (this.mem[this.pc]) << 8 | (this.mem[this.pc + 1]);

    this.counter++;

    const notes: string[] = [];

    const debug: TickInfo = {
      pc: this.pc,
      instruction,
      counter: this.counter,
      notes,
      fault: false,
    };

    this.pc += 2;

    const a = (instruction & 0xF000) >> 12;
    const b = (instruction & 0x0F00) >> 8;
    const c = (instruction & 0x00F0) >> 4;
    const n = (instruction & 0x000F);
    const nn = (instruction & 0x00FF);
    const nnn = (instruction & 0x0FFF);

    if (instruction === 0x00E0) {
      // Clear display
      for (let i = 0; i < this.display.length; i++) {
        this.display[i] = 0;
      }
    } else if (instruction === 0x00EE) {
      this.pc = this.stack.pop() ?? 0;
    } else if (a === 1) {
      this.pc = nnn;
      notes.push(`  JMP ${hex(nnn)}`);
    } else if (a === 2) {
      this.stack.push(this.pc);
      this.pc = nnn;
      notes.push(`  CALL ${hex(nnn)}`);
    } else if (a === 3) {
      if (this.v[b] === nn) {
        this.pc += 2;
        notes.push(`  SKIPPED`);
      }
    } else if (a === 4) {
      if (this.v[b] !== nn) {
        this.pc += 2;
        notes.push(`  SKIPPED`);
      }
    } else if (a === 5 && n === 0) {
      if (this.v[b] === this.v[c]) {
        this.pc += 2;
        notes.push(`  SKIPPED`);
      }
    } else if (a === 6) {
      this.v[b] = nn;
      notes.push(`  V${b.toString(16)} = ${nn}`);
    } else if (a === 7) {
      this.v[b] = (this.v[b] + nn) & 0xFF;
      notes.push(`  V${b.toString(16)} = ${this.v[b]}`);
    } else if (a === 8 && n === 0) {
      this.v[b] = this.v[c];
      notes.push(`  V${b.toString(16)} = ${this.v[b]}`);
    } else if (a === 8 && n === 1) {
      this.v[b] |= this.v[c];
      notes.push(`  V${b.toString(16)} = ${this.v[b]}`);
    } else if (a === 8 && n === 2) {
      this.v[b] &= this.v[c];
      notes.push(`  V${b.toString(16)} = ${this.v[b]}`);
    } else if (a === 8 && n === 3) {
      this.v[b] ^= this.v[c];
      notes.push(`  V${b.toString(16)} = ${this.v[b]}`);
    } else if (a === 8 && n === 4) {
      const result = this.v[b] + this.v[c];
      this.v[b] = result & 0xFF;
      this.v[15] = (this.v[b] !== result) ? 1 : 0;
      notes.push(`  V${b.toString(16)} = ${this.v[b]}`);
    } else if (a === 8 && n === 5) {
      const result = this.v[b] - this.v[c];
      this.v[b] = result & 0xFF;
      this.v[15] = (this.v[b] === result) ? 1 : 0;
      notes.push(`  V${b.toString(16)} = ${this.v[b]}`);
    } else if (a === 8 && n === 6) {
      const f = this.v[b] & 0x01;
      this.v[b] >>= 1;
      this.v[15] = f;
      notes.push(`  V${b.toString(16)} = ${this.v[b]}`);
    } else if (a === 8 && n === 7) {
      const result = this.v[c] - this.v[b];
      this.v[b] = result & 0xFF;
      this.v[15] = (this.v[b] === result) ? 1 : 0;
      notes.push(`  V${b.toString(16)} = ${this.v[b]}`);
    } else if (a === 8 && n === 0xE) {
      const f = (this.v[b] & 0x80) ? 1 : 0;
      this.v[b] = (this.v[b] << 1) & 0xFF;
      this.v[15] = f;
      notes.push(`  V${b.toString(16)} = ${this.v[b]}`);
    } else if (a === 9) {
      if (this.v[b] !== this.v[c]) {
        this.pc += 2;
        notes.push(`  SKIPPED`);
      }
    } else if (a === 0xA) {
      this.I = nnn;
      notes.push(`  I = ${hex(nnn, 3)}`);
    } else if (a === 0xB) {
      this.pc = this.v[0] + nnn;
      notes.push(`  JMP ${hex(this.v[0], 2)}} + ${hex(nnn)}`);
    } else if (a === 0xD) {
      let collision = false;
      const x = this.v[b] & 0xFF;
      const shift = (x % 8);
      const leftX = (x >> 3) % 8;
      const rightX = ((x >> 3) + 1) % 8;
      const initialY = this.v[c] & 0xFF;
      for (let row = 0; row < (n || 32); row++) {
        const y = initialY + row;
        if (y > 0x1F) {
          break;
        }
        const bits = this.mem[this.I + row];
        const leftBits = (bits >> shift) & 0xFF;
        const rightBits = (bits << (8 - shift)) & 0xFF;

        if (!collision) {
          if (this.display[(y * 8) + leftX] & leftBits) {
            collision = true;
          }
          if (this.display[(y * 8) + rightX] & leftBits) {
            collision = true;
          }
        }

        this.display[(y * 8) + leftX] ^= leftBits;
        this.display[(y * 8) + rightX] ^= rightBits;
      }
      this.v[15] = collision ? 1 : 0;
    } else if (a === 0xE && nn === 0x9E) {
      // TODO: Ex9E - SKP Vx
      // Skip next instruction if key with the value of Vx is pressed.

      // Checks the keyboard, and if the key corresponding to the value of Vx is currently in the down position, PC is increased by 2.
    } else if (a === 0xE && nn === 0xA1) {
      // TODO: Actually read the keyboard
      this.pc += 2;
      // ExA1 - SKNP Vx
      // Skip next instruction if key with the value of Vx is not pressed.

      // Checks the keyboard, and if the key corresponding to the value of Vx is currently in the up position, PC is increased by 2.


    } else if (a === 0xF && nn === 0x07) {
      this.v[b] = this.dt;
    } else if (a === 0xF && nn === 0x15) {
      this.dt = this.v[b];
    } else if (a === 0xF && nn === 0x15) {
      // TODO: Fx18 - LD ST, Vx
      // Set sound timer = Vx.

      // ST is set equal to the value of Vx.
    } else if (a === 0xF && nn === 0x1E) {
      this.I += this.v[b];
    } else if (a === 0xF && nn === 0x29) {
      this.I = this.v[b] * 5;
    } else if (a === 0xF && nn === 0x33) {
      let v = this.v[b];
      const ones = v % 10;
      v = (v - ones) / 10;
      const tens = v % 10;
      v = (v - tens) / 10;
      const hundreds = v % 10;
      this.mem[this.I] = hundreds;
      this.mem[this.I + 1] = tens;
      this.mem[this.I + 2] = ones;
      notes.push(`Saving BCD of ${this.v[b]} as ${hundreds} ${tens} ${ones}`);
    } else if (a === 0xF && nn === 0x55) {
      for (let i = 0; i <= b; i++) {
        this.mem[this.I + i] = this.v[i];
      }
      notes.push(`Saved registers to memory`);
    } else if (a === 0xF && nn === 0x65) {
      for (let i = 0; i <= b; i++) {
        this.v[i] = this.mem[this.I + i];
      }
      notes.push(`Loaded registers from memory`);

      // Cxkk - RND Vx, byte
      // Set Vx = random byte AND kk.

      // The interpreter generates a random number from 0 to 255, which is then ANDed with the value kk. The results are stored in Vx. See instruction 8xy2 for more information on AND.


      // Fx0A - LD Vx, K
      // Wait for a key press, store the value of the key in Vx.

      // All execution stops until a key is pressed, then the value of that key is stored in Vx.
    } else {
      notes.push(`Unimplemented instruction!`);
      debug.fault = true;
    }

    return debug;
  }
}
