export type SendRecord = { contactId: string; version: number };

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
