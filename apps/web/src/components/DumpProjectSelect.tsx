import { RELATIONSHIPS, type Node } from '@kreators/shared';
import { FIELD } from '../lib/ui';

/** A project select grouped by pillar, for Daily's Sort and Plan my week's brain dump rows. `none` names the empty choice. */
export function DumpProjectSelect({ projects, value, onChange, label, none, className = FIELD }: { projects: readonly Pick<Node, 'id' | 'title' | 'relationship'>[]; value: string; onChange: (id: string) => void; label: string; none: string; className?: string }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className={className}>
      <option value="">{none}</option>
      {RELATIONSHIPS.map((r) => {
        const here = projects.filter((p) => p.relationship === r.key);
        return here.length > 0 ? (
          <optgroup key={r.key} label={r.name}>
            {here.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </optgroup>
        ) : null;
      })}
    </select>
  );
}
