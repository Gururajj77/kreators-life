import { RELATIONSHIP_BY_KEY, type RelationshipKey } from '@kreators/shared';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { BAND_PATH_KEY, buildFromTemplate, taskLink, type BandPathView, type PathLine, type PathTask } from '../../lib/bandPathApi';
import { todayLocal } from '../../lib/date';
import { useMe, useRefreshAll } from '../../lib/queries';
import { sayStatus } from '../../lib/sayStatus';
import { Avatar } from '../Avatar';
import { Button } from '../Button';
import { ErrorLine } from '../ErrorLine';
import { Icon } from '../Icon';

const nameOf = (k: RelationshipKey) => RELATIONSHIP_BY_KEY[k].name;

/** The next task as a row link: on Daily when Daily shows it, else its pillar page's Tasks to do. */
function NextTask({ task, relationship }: { task: PathTask; relationship: RelationshipKey }) {
  return (
    <Link to={taskLink(task, relationship)} className="group toy toy-soft mt-sm flex min-h-[44px] items-center gap-sm rounded-tile bg-paper p-sm text-ink">
      <span className="min-w-0 flex-1">
        <span className="block text-footnote text-ink-soft">{task.onDaily ? 'Next, on Daily' : 'Next task'}</span>
        <span className="block text-subhead font-semibold">{task.title}</span>
      </span>
      <Icon icon={ArrowUpRight} size={18} className="read-arrow shrink-0" />
    </Link>
  );
}

interface CardProps {
  relationship: RelationshipKey;
  eyebrow: string;
  /** The marker's name inside the band (the Worker's word), for the band's own card only. */
  marker?: string | null;
  said: PathLine | null;
  next: PathTask | null;
  built: boolean;
  /** The page's one solid button: only the band's own Build, and only while no other main action shows. */
  solid: boolean;
  /** A band just moved to, with no place inside it yet: the session asks it. */
  pickInside?: boolean;
  busy: boolean;
  onBuild: () => void;
}

function BandCard({ relationship, eyebrow, marker = null, said, next, built, solid, pickInside = false, busy, onBuild }: CardProps) {
  const name = nameOf(relationship);
  return (
    <article data-pillar={relationship} className="flex h-full flex-col rounded-card bg-card p-md shadow-toy-soft" aria-labelledby={`band-card-${relationship}`}>
      <div className="flex items-center gap-sm">
        <Avatar relationship={relationship} size={44} decorative still />
        <div className="min-w-0 flex-1">
          <p className="m-0 text-eyebrow text-ink-soft">{eyebrow}</p>
          <h3 id={`band-card-${relationship}`} className="m-0 text-card-title">
            {marker ? `${name}, ${marker}` : name}
          </h3>
        </div>
      </div>
      {said && <p className="mt-sm m-0 text-subhead">You said: ‘{said.text}’</p>}
      <div className="mt-auto">
        {pickInside && (
          <Link to="/session" className="group toy toy-soft mt-sm flex min-h-[44px] items-center gap-sm rounded-tile bg-paper p-sm text-subhead font-semibold text-ink">
            <span className="min-w-0 flex-1">Pick where you sit inside {name}</span>
            <Icon icon={ArrowUpRight} size={18} className="read-arrow shrink-0" />
          </Link>
        )}
        {built ? (
          next ? (
            <NextTask task={next} relationship={relationship} />
          ) : (
            <Link to={`/realm/${relationship}?add=1`} className="group toy toy-soft mt-sm flex min-h-[44px] items-center gap-sm rounded-tile bg-paper p-sm text-subhead font-semibold text-ink">
              <span className="min-w-0 flex-1">Nothing waiting. Add a task to {name}</span>
              <Icon icon={ArrowUpRight} size={18} className="read-arrow shrink-0" />
            </Link>
          )
        ) : (
          <Button variant={solid ? 'primary' : 'outline'} full className="mt-sm" disabled={busy} onClick={onBuild}>
            {busy ? 'Building' : `Build the ${name} pyramid`}
          </Button>
        )}
      </div>
    </article>
  );
}

/**
 * Pillars for a band user, its two cards (2026-12-01, round 12, workflow C; plan-final section 4): Working on now (the band, where you sit
 * inside it, the line you said, its next task) and Alongside (Yourself, the line you said about it, its next task); one card when the band is
 * Yourself. A pyramid not built yet is built from its template in place (the lead's call 11: never the vibe check for these two), "Build the
 * Family pyramid" being the page's one solid button. Side by side from the laptop width when there are two, one height.
 */
export function BandCards({ path, solid = true, className = 'mt-md' }: { path: BandPathView; solid?: boolean; className?: string }) {
  const me = useMe();
  const qc = useQueryClient();
  const refresh = useRefreshAll({ plan: true });
  const [busy, setBusy] = useState<RelationshipKey | null>(null);
  const [error, setError] = useState<unknown>(null);
  const band = path.stage.relationship;
  const self: RelationshipKey = 'self';
  const answered = (k: RelationshipKey) => me.data?.relationships.find((r) => r.key === k)?.answered ?? false;
  const build = (k: RelationshipKey) => {
    if (busy) return;
    setBusy(k);
    setError(null);
    buildFromTemplate([k], answered, todayLocal())
      .then(async () => {
        await refresh();
        await qc.invalidateQueries({ queryKey: [BAND_PATH_KEY] });
        sayStatus(`Your ${nameOf(k)} pyramid is ready. Its first task is on Daily.`);
      })
      .catch((e) => setError(e))
      .finally(() => setBusy(null));
  };
  const two = band !== self;
  return (
    <div className={className}>
      <div className={`grid gap-sm ${two ? 'lg:grid-cols-2' : ''}`}>
        <BandCard relationship={band} eyebrow="Working on now" marker={path.stage.markerName} said={path.most.band} next={path.next.band} built={path.built.band} solid={solid} pickInside={path.stage.marker === null} busy={busy === band} onBuild={() => build(band)} />
        {two && <BandCard relationship={self} eyebrow="Alongside" said={path.most.self} next={path.next.self} built={path.built.self} solid={false} busy={busy === self} onBuild={() => build(self)} />}
      </div>
      <ErrorLine e={error} className="mt-xs" />
    </div>
  );
}
