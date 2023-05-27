export default class Chip8 {
  private pc: number;
  private stack: number[];
  private v: [
    number, number, number, number, number, number, number, number,
    number, number, number, number, number, number, number, number,
  ];
  private I: number;

  constructor() {
    this.pc = 0x200;
    this.stack = [];
    this.v = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    this.I = 0;
  }

  tick() {

  }
}
