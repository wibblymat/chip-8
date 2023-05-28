export function hex(value: number, size = 4) {
  return `0x${value.toString(16).padStart(size, '0')}`;
}
