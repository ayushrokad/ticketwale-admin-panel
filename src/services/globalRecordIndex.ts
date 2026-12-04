import type { GlobalSearchResultItem } from '../components/ui/Modal';

const indexedRecords = new Map<string, GlobalSearchResultItem>();

/**
 * Registers verified API records loaded in the UI so Global Search can match across
 * loaded organizations, events, bookings, tickets, customers, transactions, refunds,
 * payouts, alerts, support chats, and platform team members without mocking data.
 */
export function registerSearchableRecords(items: GlobalSearchResultItem[]): void {
  for (const item of items) {
    indexedRecords.set(`${item.category}:${item.id}`, item);
  }
}

export function clearSearchableRecords(): void {
  indexedRecords.clear();
}

export function searchIndexedRecords(query: string): GlobalSearchResultItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const matches: GlobalSearchResultItem[] = [];
  for (const item of indexedRecords.values()) {
    const hay = `${item.title} ${item.identifier} ${item.meta} ${item.category}`.toLowerCase();
    if (hay.includes(q)) {
      matches.push(item);
    }
    if (matches.length >= 40) break;
  }
  return matches;
}
