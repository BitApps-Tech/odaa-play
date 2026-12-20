export function normalizePhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  if (/^0[79]\d{8}$/.test(digits)) {
    return `+251${digits.slice(1)}`;
  }
  if (/^251[79]\d{8}$/.test(digits)) {
    return `+${digits}`;
  }
  if (/^[79]\d{8}$/.test(digits)) {
    return `+251${digits}`;
  }
  return null;
}
