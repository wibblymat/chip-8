import Chip8, { TickInfo } from "./chip8";
import { hex } from "./util";

function initUI() {
  const rom = document.getElementById('rom') as HTMLSelectElement | null;
  const reset = document.getElementById('reset') as HTMLButtonElement | null;
  const load = document.getElementById('load') as HTMLButtonElement | null;
  const step = document.getElementById('step') as HTMLButtonElement | null;
  const play = document.getElementById('play') as HTMLButtonElement | null;
  const clear = document.getElementById('clear') as HTMLButtonElement | null;
  const display = document.getElementById('display') as HTMLCanvasElement | null;
  const debug = document.getElementById('debug') as HTMLTextAreaElement | null;

  if (!rom || !reset || !load || !step || !play || !clear || !display || !debug) {
    throw new Error(`Missing HTML elements`);
  }

  display.width = 64;
  display.height = 32;

  return {
    rom,
    reset,
    load,
    step,
    play,
    clear,
    display,
    debug,
  };
}

async function loadROM(path: string) {
  const response = await fetch(path);
  const buffer = await response.arrayBuffer();
  return buffer;
}

const ui = initUI();
const context = ui.display.getContext('2d');
if (!context) throw new Error(`Couldn't get canvas context`);
const pixelBuffer = context.getImageData(0, 0, 64, 32);

function redraw(pixelBuffer: ImageData, display: Uint8Array) {
  for (let i = 0; i < display.length; i++) {
    let bits = display[i];
    for (let b = 7; b >= 0; b--) {
      pixelBuffer.data[(((i * 8) + b) * 4)] = (bits & 0x01) ? 0xFF : 0;
      pixelBuffer.data[(((i * 8) + b) * 4) + 1] = (bits & 0x01) ? 0xFF : 0;
      pixelBuffer.data[(((i * 8) + b) * 4) + 2] = (bits & 0x01) ? 0xFF : 0;
      pixelBuffer.data[(((i * 8) + b) * 4) + 3] = 0xFF;
      bits >>= 1;
    }
  }
  context?.putImageData(pixelBuffer, 0, 0);
}

let chip8 = new Chip8();

let playing = false;

ui.load.addEventListener('click', async () => {
  const romName = ui.rom.value;
  if (romName) {
    ui.debug.textContent += `Loading ${romName}... `;
    const romBuffer = await loadROM(`roms/${romName}`);
    ui.debug.textContent += `Loaded!\n`;
    chip8 = new Chip8(new Uint8Array(romBuffer));
  }
});

ui.clear.addEventListener('click', async () => {
  ui.debug.textContent = ``;
});

function updateDebug(debug: TickInfo) {
  ui.debug.textContent += `#${debug.counter} ${hex(debug.pc)}: ${hex(debug.instruction)}\n`;
  for (const note of debug.notes) {
    ui.debug.textContent += `  ${note}\n`;
  }
}

ui.step.addEventListener('click', () => {
  playing = false;
  const debug = chip8.tick();
  updateDebug(debug);
  redraw(pixelBuffer, chip8.screen);
});

let lastFrameTime = 0;
let tickCount = 0; // Tick counter is preserved across frames so that partial ticks add up

function play() {
  if (!playing) return;

  requestAnimationFrame(play);

  const currentFrameTime = performance.now();

  const dT = Math.min(currentFrameTime - lastFrameTime, 200) / 1000;
  tickCount += 500 * dT;

  while (tickCount-- > 0) {
    const debug = chip8.tick();
    if (debug.fault) {
      updateDebug(debug);
      playing = false;
    }
  }

  lastFrameTime = currentFrameTime;
  redraw(pixelBuffer, chip8.screen);
}

ui.play.addEventListener('click', () => {
  playing = true;
  lastFrameTime = performance.now();
  play();
});
