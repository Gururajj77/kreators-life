import { intakeLine, MAX_SETUP_GOALS, SETUP_BLOCKER_BY_KEY, SETUP_BLOCKER_GROUPS, SETUP_GOAL_BY_KEY, SETUP_GOAL_GROUPS, type ChoiceGroup, type IconName, type MeResponse, type SetupAnswers } from '@kreators/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { api, ApiError } from '../lib/api';
import { keys, useMe, useRefreshAll } from '../lib/queries';
import { chip } from '../lib/ui';
import { AppIcon } from './AppIcon';
import { AppSuggestions } from './AppSuggestions';
import { errorText } from './ErrorLine';
import { Fold } from './Fold';
import { Icon } from './Icon';

type Lists = { goals: string[]; blockers: string[] };

/**
 * Profile's "What you came for" (2026-11-29, the life plan's step 4; the founder: "allow the setup chats answers to be updated later based on
 * the goals later, but show them as suggestions"): the goals and what gets in the way from the setup chat (`users.intake_json`), as the chat's
 * own chips in its own groups (SETUP_GOAL_GROUPS, SETUP_BLOCKER_GROUPS, MAX_SETUP_GOALS goals at most), each tap saved at once through
 * `PATCH /me {intake, intakeAt}`. The saves go one after another (`scope`), each guarded on the save the one before left, so a quick run of
 * taps lands whole and a tab left open never writes over a newer change (409: read again). Nothing switches an app: once a change is saved,
 * the apps that fit and are hidden show under it with an outline Show each (components/AppSuggestions.tsx). The strategy session's areas card,
 * its suggestions (`areaSuggestions`), Features' "Fits you" and the setup chat's second go all read the same intake, so the change reaches
 * them with no second copy.
 */
export function WhatYouCameFor() {
  const qc = useQueryClient();
  const me = useMe();
  const refresh = useRefreshAll();
  const [said, setSaid] = useState('');
  const [changed, setChanged] = useState(false);
  // The answers the page opened with: after a change, only the apps the change brought are offered, never ones the person already had a
  // chance to show (an app unticked in the setup chat, or hidden since; 2026-11-29, the step-4 review).
  const opened = useRef<SetupAnswers | null>(null);
  const save = useMutation({
    mutationKey: ['intake'],
    scope: { id: 'intake' },
    // The `at` is read when the save's turn comes, so a second tap is guarded on the save the first one left.
    mutationFn: ({ goals, blockers }: Lists & { note: string }) => api.updateMe({ intake: { goals, blockers }, intakeAt: qc.getQueryData<MeResponse>(keys.me)?.user.intake.at ?? null }),
    onMutate: ({ goals, blockers }) => {
      setSaid('Saving…');
      const was = qc.getQueryData<MeResponse>(keys.me);
      if (was) qc.setQueryData<MeResponse>(keys.me, { ...was, user: { ...was.user, intake: { ...was.user.intake, goals, blockers } } });
      return { was };
    },
    onSuccess: (r, { note }) => {
      // Only the new `at` is taken from the answer, so the lists a later tap already put on the screen stay there.
      const now = qc.getQueryData<MeResponse>(keys.me);
      if (now && r.user) qc.setQueryData<MeResponse>(keys.me, { ...now, user: { ...now.user, intake: { ...now.user.intake, at: r.user.intake.at, base: r.user.intake.base } } });
      setSaid(['Saved.', note].filter(Boolean).join(' '));
      setChanged(true);
    },
    onError: (e, _v, ctx) => {
      if (e instanceof ApiError && e.status === 409) return setSaid('Changed somewhere else. Reloaded.');
      if (ctx?.was) qc.setQueryData<MeResponse>(keys.me, ctx.was);
      setSaid(`Not saved. ${errorText(e)}`);
    },
    // Read the account again once the last of a quick run of taps is in, so a refetch never lands between two saves.
    onSettled: async () => {
      if (qc.isMutating({ mutationKey: ['intake'] }) <= 1) await refresh();
    },
  });
  const user = me.data?.user;
  if (!user) return null;
  opened.current ??= { identities: [...user.identities], goals: [...user.intake.goals], blockers: [...user.intake.blockers] };
  const { goals, blockers } = user.intake;
  const atMax = goals.length >= MAX_SETUP_GOALS;
  // Start from the cached account, so two quick taps build on each other.
  const current = (): Lists => {
    const i = qc.getQueryData<MeResponse>(keys.me)?.user.intake ?? user.intake;
    return { goals: [...i.goals], blockers: [...i.blockers] };
  };
  const tapGoal = (k: string) => {
    const now = current();
    if (now.goals.includes(k)) return save.mutate({ ...now, goals: now.goals.filter((g) => g !== k), note: '' });
    if (now.goals.length >= MAX_SETUP_GOALS) return;
    save.mutate({ ...now, goals: [...now.goals, k], note: '' });
  };
  const tapBlocker = (k: string) => {
    const now = current();
    save.mutate({ ...now, blockers: now.blockers.includes(k) ? now.blockers.filter((b) => b !== k) : [...now.blockers, k], note: '' });
  };
  const line = intakeLine(goals, blockers);
  return (
    <section className="mt-lg" aria-labelledby="came-for-heading" id="came-for">
      <h2 id="came-for-heading" className="text-title2">
        What you came for
      </h2>
      <p className="mt-xs m-0 text-subhead text-ink-soft">{line || 'Nothing yet. Pick what you want below.'}</p>
      <div className="mt-sm flex flex-col gap-sm">
        <Fold title="What you want" hint={`${goals.length} of ${MAX_SETUP_GOALS} picked`}>
          <ChipGroups groups={SETUP_GOAL_GROUPS} picked={goals} label={(k) => SETUP_GOAL_BY_KEY[k]?.label} icon={(k) => SETUP_GOAL_BY_KEY[k]?.icon} blocked={(k) => atMax && !goals.includes(k)} onTap={tapGoal} />
          {atMax && <p className="mt-xs m-0 text-caption text-ink-soft">That's {MAX_SETUP_GOALS}, the most. Untick one to swap it.</p>}
        </Fold>
        <Fold title="What gets in the way" hint={blockers.length ? `${blockers.length} picked` : undefined}>
          <ChipGroups groups={SETUP_BLOCKER_GROUPS} picked={blockers} label={(k) => SETUP_BLOCKER_BY_KEY[k]?.label} icon={(k) => SETUP_BLOCKER_BY_KEY[k]?.icon} blocked={() => false} onTap={tapBlocker} />
        </Fold>
      </div>
      <p className="mt-xs m-0 text-caption text-ink-soft">A change here never switches an app. The apps that fit show up here for you to pick.</p>
      <p role="status" aria-live="polite" className="m-0 text-caption text-ink-soft">
        {said}
      </p>
      {changed && <AppSuggestions className="mt-md" level="h3" headingId="came-for-apps" fallback="came-for-heading" title="These apps fit your new answers" empty="Your apps already fit your new answers." since={opened.current} plan={false} />}
    </section>
  );
}

/** The setup chat's chips in its groups: an eyebrow with the group's icon, then its choices, each a pill pressed while picked, with a tick. */
function ChipGroups({ groups, picked, label, icon, blocked, onTap }: { groups: readonly ChoiceGroup[]; picked: readonly string[]; label: (k: string) => string | undefined; icon: (k: string) => IconName | undefined; blocked: (k: string) => boolean; onTap: (k: string) => void }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-sm">
      {groups.map((g, gi) => (
        <div key={g.label} role="group" aria-labelledby={`${id}-${gi}`}>
          <p id={`${id}-${gi}`} className="m-0 flex items-center gap-xs text-eyebrow uppercase text-ink-soft">
            <AppIcon name={g.icon} size={14} />
            {g.label}
          </p>
          <div className="mt-xs fill-row-all flex flex-wrap gap-xs">
            {g.keys.map((k) => {
              const words = label(k);
              if (!words) return null;
              const on = picked.includes(k);
              const mark = icon(k);
              return (
                <button key={k} type="button" aria-pressed={on} disabled={blocked(k)} onClick={() => onTap(k)} className={`${chip(on)} text-left disabled:opacity-60`}>
                  {on ? <Icon icon={Check} size={16} strokeWidth={3} className="mr-xs inline-block align-[-3px]" /> : mark ? <AppIcon name={mark} size={16} className="mr-xs inline-block align-[-3px]" /> : null}
                  {words}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
