export function kesToCents(raw: string): number | null {
  const n = Number(raw.trim());
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100);
}

export function centsToKesInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function formatKes(cents: number): string {
  return `KES ${centsToKesInput(cents)}`;
}
