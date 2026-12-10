import { useEffect, useMemo, useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { Clock, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { MotionModalContent } from '../motion';
import { MASTER_NAVIGATION } from '../../auth/permissions';
import { useAuth } from '../../auth/AuthContext';
import { fetchApiResource } from '../../services/apiClient';
import { searchIndexedRecords } from '../../services/globalRecordIndex';
import { Button } from './Button';
import { SearchField } from './controls/SearchField';

export interface GlobalSearchResultItem {
  id: string;
  category:
    | 'Organizations'
    | 'Events'
    | 'Customers'
    | 'Bookings'
    | 'Tickets'
    | 'Transactions'
    | 'Refunds'
    | 'Payouts'
    | 'Platform Team'
    | 'Support Conversations'
    | 'Alerts';
  title: string;
  identifier: string;
  meta: string;
  path: string;
}

const SEARCH_CATEGORIES: GlobalSearchResultItem['category'][] = [
  'Organizations',
  'Events',
  'Customers',
  'Bookings',
  'Tickets',
  'Transactions',
  'Refunds',
  'Payouts',
  'Platform Team',
  'Support Conversations',
  'Alerts',
];

const CATEGORY_RESOURCE_MAP: Record<
  GlobalSearchResultItem['category'],
  Parameters<ReturnType<typeof useAuth>['can']>[0]
> = {
  Organizations: 'organizations',
  Events: 'events',
  Customers: 'customers',
  Bookings: 'orders',
  Tickets: 'tickets',
  Transactions: 'finance',
  Refunds: 'finance',
  Payouts: 'finance',
  'Platform Team': 'team',
  'Support Conversations': 'support',
  Alerts: 'alerts',
};

export function CommandPaletteModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [entityResults, setEntityResults] = useState<GlobalSearchResultItem[]>([]);
  const [recentQueries, setRecentQueries] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const navigate = useNavigate();
  const { can } = useAuth();

  useEffect(() => {
    if (!open) {
      setQuery('');
      setDebouncedQuery('');
      setEntityResults([]);
      setActiveIndex(0);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 180);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!open || !debouncedQuery) {
      setEntityResults([]);
      setSearching(false);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const cachedMatches = searchIndexedRecords(debouncedQuery).filter((item) =>
      can(CATEGORY_RESOURCE_MAP[item.category])
    );

    fetchApiResource<{ items: GlobalSearchResultItem[] }>('/api/super-admin/search', { q: debouncedQuery })
      .then((res) => {
        if (cancelled) return;
        const remote =
          res.status === 'ready'
            ? (res.data.items ?? []).filter((item) => can(CATEGORY_RESOURCE_MAP[item.category]))
            : [];
        const merged = new Map<string, GlobalSearchResultItem>();
        for (const item of [...remote, ...cachedMatches]) {
          merged.set(`${item.category}:${item.id}`, item);
        }
        setEntityResults(Array.from(merged.values()));
      })
      .finally(() => {
        if (!cancelled) setSearching(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, debouncedQuery, can]);

  const navMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MASTER_NAVIGATION.filter((item) => can(item.resource))
      .filter(
        (item) =>
          !q ||
          item.label.toLowerCase().includes(q) ||
          item.moduleNumber.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [query, can]);

  const groupedEntities = useMemo(() => {
    return SEARCH_CATEGORIES.map((category) => ({
      category,
      items: entityResults.filter((item) => item.category === category),
    })).filter((g) => g.items.length > 0);
  }, [entityResults]);

  const flatDestinations = useMemo(() => {
    const nav = navMatches.map((n) => ({ path: n.path, queryLabel: query }));
    const ent = groupedEntities.flatMap((g) =>
      g.items.map((item) => ({ path: item.path, queryLabel: query }))
    );
    return [...nav, ...ent];
  }, [groupedEntities, navMatches, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [navMatches.length, entityResults.length]);

  function openPath(path: string, recordSearch?: string) {
    if (recordSearch && recordSearch.trim().length > 1) {
      setRecentQueries((prev) =>
        [recordSearch.trim(), ...prev.filter((q) => q !== recordSearch.trim())].slice(0, 5)
      );
    }
    navigate(path);
    onClose();
  }

  function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => Math.min(Math.max(0, flatDestinations.length - 1), prev + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => Math.max(0, prev - 1));
    } else if (e.key === 'Enter' && flatDestinations[activeIndex]) {
      e.preventDefault();
      const target = flatDestinations[activeIndex];
      openPath(target.path, target.queryLabel);
    }
  }

  let flatCursor = -1;

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="overlay-backdrop" />
        <Dialog.Popup
          aria-label="Global search"
          className="modal-panel surface-raised"
          style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 61,
          }}
        >
          <MotionModalContent style={{ display: 'flex', flexDirection: 'column', maxHeight: 'inherit', height: '100%' }}>
          <div className="modal-panel-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <SearchField
                  autoFocus
                  loading={searching}
                  value={query}
                  onChange={setQuery}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Search organizations, events, customers, bookings, tickets, alerts…"
                  ariaLabel="Global search input"
                />
              </div>
              <Dialog.Close
                render={
                  <Button iconOnly variant="tertiary" aria-label="Close search" tooltip="Close">
                    <X size={16} strokeWidth={1.5} aria-hidden="true" />
                  </Button>
                }
              />
            </div>
          </div>

        <div className="modal-panel-body">
          {!query && recentQueries.length > 0 && (
            <div>
              <div className="type-caption" style={{ marginBottom: 'var(--space-2)' }}>Recent Searches</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                {recentQueries.map((rq) => (
                  <Button
                    key={rq}
                    size="sm"
                    variant="tertiary"
                    onClick={() => setQuery(rq)}
                  >
                    <Clock size={12} strokeWidth={1.5} aria-hidden="true" />
                    <span>{rq}</span>
                  </Button>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="type-caption" style={{ marginBottom: 'var(--space-2)' }}>
              Permitted Super Admin Modules
            </div>
            {navMatches.length === 0 ? (
              <p className="type-footnote">No matching modules for &ldquo;{query}&rdquo;.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
                {navMatches.map((item) => {
                  flatCursor += 1;
                  const idx = flatCursor;
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`quick-action-link ${isActive ? 'is-active' : ''}`.trim()}
                      style={{ border: 'none', cursor: 'pointer', fontFamily: 'inherit', width: '100%' }}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => openPath(item.path, query)}
                    >
                      <span>{item.label}</span>
                      <span className="type-footnote">{item.category} · {item.moduleNumber}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {debouncedQuery && (
            <div className="tw-separator-top">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-2)' }}>
                <span className="type-caption">Connected Record Results</span>
              </div>
              {!searching && groupedEntities.length === 0 ? (
                <p className="type-footnote">No connected records matched &ldquo;{debouncedQuery}&rdquo;.</p>
              ) : (
                groupedEntities.map((group) => (
                  <div key={group.category} style={{ marginBottom: 'var(--space-3)' }}>
                    <div className="type-footnote" style={{ marginBottom: 'var(--space-1)' }}>{group.category}</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
                      {group.items.map((item) => {
                        flatCursor += 1;
                        const idx = flatCursor;
                        const isActive = idx === activeIndex;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            className={`quick-action-link ${isActive ? 'is-active' : ''}`.trim()}
                            style={{ border: 'none', cursor: 'pointer', fontFamily: 'inherit', width: '100%' }}
                            onMouseEnter={() => setActiveIndex(idx)}
                            onClick={() => openPath(item.path, query)}
                          >
                            <span>{item.title}</span>
                            <span className="type-footnote mono">{item.identifier} · {item.meta}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
          </MotionModalContent>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
