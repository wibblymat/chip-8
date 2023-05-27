export default class Chip8 {
  private pc: number;
  private stack: number[];
  private v: [
    number, number, number, number, number, number, number, number,
    number, number, number, number, number, number, number, number,
  ];
  private I: number;

  private mem: Uint8Array;

  constructor() {
    this.pc = 0x200;
    this.stack = [];
    this.v = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    this.I = 0;

    this.mem = new Uint8Array(4096);
  }

  tick() {

  }
}
