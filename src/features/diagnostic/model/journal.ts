export type JournalEntry =
  | { kind: 'trial'; label: string; reading: string; exact: number; sound: number }
  | { kind: 'diagnosis'; label: string; basis: string }
  | { kind: 'swap'; label: string; detail: string }
  | { kind: 'verify'; label: string; detail: string; passed: boolean }
  | { kind: 'closed'; label: string; detail: string }
  | { kind: 'reset'; label: string; detail: string };

export const entryTitle = (entry: JournalEntry) => entry.label;
export const entryDetail = (entry: JournalEntry) => {
  if (entry.kind === 'trial') return `${entry.reading}｜读数相符 ${entry.exact} 条（仅声振 ${entry.sound} 条）`;
  if (entry.kind === 'diagnosis') return entry.basis;
  return entry.detail;
};
