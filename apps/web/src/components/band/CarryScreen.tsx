import { CARRY_AGAIN_CHOICES, CARRY_MAX, cleanOwnInsecurity, OWN_CARRY_MAX, ownInsecurityProblem } from '@kreators/shared/band';
import { X } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { FIELD } from '../../lib/ui';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { radioSegment } from '../session/radioPill';

export interface CarryLine {
  key: string;
  text: string;
}

/** A toggle for a whole line (Discover’s Words, drawn as a tile in plain ink), `aria-pressed`. */
const toggleClass = (on: boolean) =>
  `toy flex min-h-[56px] w-full items-center gap-sm rounded-tile border-2 p-sm text-left text-callout disabled:opacity-60 ${on ? 'border-ink bg-ink text-on-ink' : 'toy-soft border-line bg-card text-ink'}`;

/**
 * What you carry (2026-12-01, round 12 C; the founder: "what about insecurities", then "give option to add own insecurities as well"): six
 * lines from the leading bands as toggles in a column, up to three, a "None of these" toggle that clears them, and "Add your own", a one-line
 * field for a line in the person’s own words (1 to 80 letters, `ownInsecurityProblem`, the server’s own check), up to three in all with the
 * picked ones. At a monthly check each line carried last time, picked or the person’s own, comes first with the question `in.again` and two
 * answers. Nothing here is scored; the person’s own lines are theirs alone.
 */
export function CarryScreen({
  stem,
  againStem,
  lines,
  last,
  picked,
  own,
  none,
  again,
  onToggle,
  onNone,
  onAgain,
  onAddOwn,
  onRemoveOwn,
  safety = null,
}: {
  stem: string;
  againStem: string;
  lines: readonly CarryLine[];
  /** Lines carried last time: a picked one by its key, an own one as `own:<words>`. */
  last: readonly CarryLine[];
  picked: readonly string[];
  own: readonly string[];
  none: boolean;
  again: Readonly<Record<string, 0 | 1>>;
  onToggle: (key: string) => void;
  onNone: () => void;
  onAgain: (key: string, v: 0 | 1) => void;
  onAddOwn: (text: string) => void;
  onRemoveOwn: (text: string) => void;
  /** Family’s safety line (from the Worker), given only while a line about limits shows. In plain ink here, never Family’s colour: before
   *  the reveal nothing says which line belongs to which band. */
  safety?: string | null;
}) {
  const ids = useId();
  const total = picked.length + own.length + last.filter((l) => again[l.key] === 0).length;
  const full = total >= CARRY_MAX;
  const [adding, setAdding] = useState(false);
  const [typed, setTyped] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const add = () => {
    const why = ownInsecurityProblem(typed);
    if (why) {
      setProblem(why);
      field.current?.focus();
      return;
    }
    const t = cleanOwnInsecurity(typed);
    if (own.some((o) => o.toLowerCase() === t.toLowerCase())) {
      setProblem('You added that one already.');
      return;
    }
    onAddOwn(t);
    setTyped('');
    setProblem(null);
    setAdding(false);
  };
  return (
    <div className="flex flex-col gap-sm">
      {safety && (
        <p className="m-0 rounded-tile border-2 border-line bg-card p-sm text-subhead">{safety}</p>
      )}
      {last.length > 0 && (
        <div className="flex flex-col gap-xs">
          {last.map((l) => (
            <div key={l.key} className="rounded-tile bg-card p-sm shadow-toy-soft">
              <p id={`${ids}-${l.key}`} className="m-0 text-callout">
                “{l.text}”
              </p>
              <p className="mt-xs m-0 text-caption text-ink-soft">{againStem}</p>
              <div role="radiogroup" aria-labelledby={`${ids}-${l.key}`} className="mt-xs grid grid-cols-2 gap-xs">
                {CARRY_AGAIN_CHOICES.map((word, v) => (
                  <label key={word} className={radioSegment(again[l.key] === v)}>
                    <input type="radio" name={`${ids}-again-${l.key}`} value={v} checked={again[l.key] === v} onChange={() => onAgain(l.key, v as 0 | 1)} className="sr-only" />
                    <span className="whitespace-nowrap">{word}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      <p className="m-0 text-title3">{stem}</p>
      <div role="group" aria-label={stem} className="flex flex-col gap-xs">
        {lines.map((l) => {
          const on = picked.includes(l.key);
          return (
            <button key={l.key} type="button" aria-pressed={on} disabled={!on && full} onClick={() => onToggle(l.key)} className={toggleClass(on)}>
              <span>{l.text}</span>
            </button>
          );
        })}
        {own.map((t) => (
          <div key={t} className="flex items-center gap-xs rounded-tile border-2 border-ink bg-ink p-xs pl-sm text-on-ink">
            <span className="min-w-0 flex-1 text-callout">{t}</span>
            <button type="button" onClick={() => onRemoveOwn(t)} aria-label={`Take out your own line: ${t}`} className="flex size-[44px] shrink-0 items-center justify-center rounded-pill">
              <Icon icon={X} size={18} />
            </button>
          </div>
        ))}
        <button type="button" aria-pressed={none} onClick={onNone} className={toggleClass(none)}>
          <span>None of these</span>
        </button>
      </div>
      <Button
        variant="outline"
        size="sm"
        plusToX
        expanded={adding}
        className="self-start"
        disabled={full && !adding}
        onClick={() => {
          if (adding) return void (setAdding(false), setTyped(''), setProblem(null));
          setAdding(true);
          requestAnimationFrame(() => field.current?.focus());
        }}
      >
        Add your own
      </Button>
      {adding && (
        <div className="rounded-tile bg-card p-sm shadow-toy-soft">
          <label className="block">
            <span className="block text-subhead font-semibold">In your own words</span>
            <input
              ref={field}
              value={typed}
              maxLength={OWN_CARRY_MAX + 20}
              onChange={(e) => (setTyped(e.target.value), setProblem(null))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  add();
                }
              }}
              aria-invalid={problem ? true : undefined}
              aria-describedby={`${ids}-own-note`}
              className={FIELD}
            />
          </label>
          <p id={`${ids}-own-note`} role={problem ? 'alert' : undefined} className="mt-xs m-0 text-caption text-ink-soft">
            {problem ?? 'One short line. Only you see it.'}
          </p>
          <div className="mt-xs flex flex-wrap justify-end gap-xs">
            <Button variant="outline" size="sm" onClick={() => (setAdding(false), setTyped(''), setProblem(null))}>
              Cancel
            </Button>
            <Button variant="outline" size="sm" onClick={add}>
              Add it
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
