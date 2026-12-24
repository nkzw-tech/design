export function numberOption(value: string | undefined, fallback: number) {
  return value?.trim() && Number.isFinite(Number(value)) ? Number(value) : fallback;
}
