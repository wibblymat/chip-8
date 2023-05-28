import Chip8 from "./chip8";

function hex(value: number) {
  return `0x${value.toString(16).padStart(4, '0')}`;
}

function initUI() {
  const rom = document.getElementById('rom') as HTMLSelectElement | null;
  const reset = document.getElementById('reset') as HTMLButtonElement | null;
  const load = document.getElementById('load') as HTMLButtonElement | null;
  const step = document.getElementById('step') as HTMLButtonElement | null;
  const play = document.getElementById('play') as HTMLButtonElement | null;
  const display = document.getElementById('display') as HTMLDivElement | null;
  const debug = document.getElementById('debug') as HTMLTextAreaElement | null;

  if (!rom || !reset || !load || !step || !play || !display || !debug) {
    throw new Error(`Missing HTML elements`);
  }

  return {
    rom,
    reset,
    load,
    step,
    play,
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
let chip8 = new Chip8();

ui.load?.addEventListener('click', async () => {
  const romName = ui.rom.value;
  if (romName) {
    ui.debug.textContent += `Loading ${romName}... `;
    const romBuffer = await loadROM(`roms/${romName}`);
    ui.debug.textContent += `Loaded!\n`;
    chip8 = new Chip8(new Uint8Array(romBuffer));
  }
});

ui.step?.addEventListener('click', () => {
  const debug = chip8.tick();
  ui.debug.textContent += `#${debug.counter} ${hex(debug.pc)}: ${hex(debug.instruction)}\n`;
  for (const note of debug.notes) {
    ui.debug.textContent += `  ${note}\n`;
  }
});
