import { useId } from 'react';
import { SELECT_SM } from '../lib/ui';

/**
 * A filter that picks one value from a list: a short label and a dropdown, in place of a long row of pills. Put several side by side
 * in `FilterBar`; each takes the free width of its cell, so on a phone (one per line) the dropdown fills the line beside its label.
 */
export function FilterSelect<K extends string>({ label, value, items, onChange }: { label: string; value: K; items: readonly { key: K; label: string }[]; onChange: (k: K) => void }) {
  const id = useId();
  return (
    <div className="flex min-w-0 items-center gap-xs">
      <label htmlFor={id} className="w-[76px] shrink-0 text-subhead text-ink-soft md:w-auto">
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value as K)} className={`${SELECT_SM} min-w-0 flex-1`}>
        {items.map((i) => (
          <option key={i.key} value={i.key}>
            {i.label}
          </option>
        ))}
      </select>
    </div>
  );
}

/**
 * Filters in one line from the tablet width up (as many columns as filters, three at most; exactly four take two rows of two on a tablet and
 * one line from `lg`, 2026-11-29), one per line on a phone. Five or more take two columns on a tablet and three from `lg` (the round-10
 * review, 2026-11-30: three in a tablet's 464px column left each picked value two or three letters).
 */
export function FilterBar({ children, label = 'Filters', count }: { children: React.ReactNode; label?: string; count: number }) {
  return (
    <div role="group" aria-label={label} className={`grid gap-xs md:gap-md ${count === 4 ? 'md:grid-cols-2 lg:grid-cols-4' : count >= 5 ? 'md:grid-cols-2 lg:grid-cols-3' : count === 3 ? 'md:grid-cols-3' : count === 2 ? 'md:grid-cols-2' : ''}`}>
      {children}
    </div>
  );
}
