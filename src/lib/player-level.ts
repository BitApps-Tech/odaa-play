export function levelFromXp(xp: number) {
  return Math.max(1, Math.floor(xp / 360) + 1);
}

export function nextLevelXp(level: number) {
  return level * 360;
}

export function initialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "P";
  const second = parts[1]?.[0] ?? parts[0]?.[1] ?? "L";
  return `${first}${second}`.toUpperCase();
}
