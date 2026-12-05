export const SESSION_LIMIT = 6;
export function sessionAllowance(bookings: { status: string; created_at: string }[], expiresAt: string | null) {
  if (!expiresAt) return { used: 0, reserved: 0, remaining: 0 };
  const start = new Date(expiresAt); start.setUTCFullYear(start.getUTCFullYear() - 1);
  const current = bookings.filter((b) => Date.parse(b.created_at) >= start.getTime() && b.status !== "cancelled");
  const used = current.filter((b) => b.status === "completed").length;
  const reserved = current.length - used;
  return { used, reserved, remaining: Math.max(0, SESSION_LIMIT - current.length) };
}
export function validatePlacementDates(status: string, startsOn: string | null, endsOn: string | null, now = Date.now()) {
  if (status === "requested") return;
  if (!startsOn || !endsOn) throw new Error("Add the internship start and end dates");
  const start = new Date(`${startsOn}T00:00:00Z`);
  const minimumEnd = new Date(start);
  minimumEnd.setUTCMonth(minimumEnd.getUTCMonth() + 6);
  const end = Date.parse(`${endsOn}T00:00:00Z`);
  if (!Number.isFinite(end) || end < minimumEnd.getTime()) throw new Error("The internship must span at least six months");
  if (status === "completed" && end > now) throw new Error("An internship cannot be completed before its end date");
}
