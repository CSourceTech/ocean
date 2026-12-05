export type SendRecord = { contactId: string; version: number };

/** Quotas reset at midnight India time, regardless of server timezone. */
export function outreachDayStart(now = Date.now()) {
  const offset = 330 * 60 * 1000;
  return new Date(Math.floor((now + offset) / 86400000) * 86400000 - offset).toISOString();
}
export function remainingOutreachQuota(limit: number, sentToday: number) {
  return Math.max(0, limit - sentToday);
}

/**
 * Picks today's contacts for one student.
 * - Resume changed since the last send: re-send the new version to contacts already reached first.
 * - Then fill up with contacts never sent to before.
 * - Never the same version to the same contact twice.
 */
export function pickContacts(contactIds: string[], history: SendRecord[], currentVersion: number, dailyLimit = 100): string[] {
  const reached = new Set(history.map((h) => h.contactId));
  const gotCurrent = new Set(history.filter((h) => h.version === currentVersion).map((h) => h.contactId));
  const picked: string[] = [];
  for (const c of contactIds) {
    if (picked.length >= dailyLimit) return picked;
    if (reached.has(c) && !gotCurrent.has(c)) picked.push(c);
  }
  for (const c of contactIds) {
    if (picked.length >= dailyLimit) break;
    if (!reached.has(c)) picked.push(c);
  }
  return picked;
}
