export function visitorCount(state: Record<string, unknown[]>) {
  return Object.values(state).filter((entries) => entries.length > 0).length;
}