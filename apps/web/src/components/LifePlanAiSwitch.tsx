import { LIFE_PLAN_AI_HINT, LIFE_PLAN_AI_SWITCH, type MeResponse } from '@kreators/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { api } from '../lib/api';
import { useModules } from '../lib/modules';
import { keys, useMe } from '../lib/queries';
import { ErrorLine } from './ErrorLine';
import { Toggle } from './Toggle';

/** AI chat is the assistant and the Companion: the life plan's switch shows while either is on for the person (All tables is not needed). */
export function useAiChatAgentsOn(): boolean {
  const { modules } = useModules();
  const on = (key: string) => modules.some((m) => m.key === key && m.on && m.available);
  return on('assistant') || on('companion');
}

/**
 * Let AI chat read my life plan (2026-11-30, the founder's yes: "add one clear switch on the life map itself ... off by default"): the plan's
 * one switch for the assistant and the Companion, `users.ai_life_plan`, the same yes on the life map and under AI chat on the Profile tab.
 * The newest tap shows at once and the taps go one after another; a refusal puts the switch back and says why under it. Nothing is drawn
 * while neither AI chat is on.
 */
export function LifePlanAiSwitch({ className = '' }: { className?: string }) {
  const qc = useQueryClient();
  const me = useMe();
  const agents = useAiChatAgentsOn();
  const [shown, setShown] = useState<boolean | null>(null);
  const [error, setError] = useState<unknown>(null);
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const latest = useRef(0);
  if (!agents || !me.data) return null;
  const flip = (on: boolean) => {
    const n = ++latest.current;
    setShown(on);
    setError(null);
    const go = chain.current.catch(() => undefined).then(() => api.aiLifePlan(on));
    chain.current = go;
    go.then(
      (answer) => {
        qc.setQueryData<MeResponse>(keys.me, (old) => (old ? { ...old, user: { ...old.user, aiLifePlan: answer.aiLifePlan } } : old));
        if (latest.current === n) setShown(null);
      },
      async (e: unknown) => {
        if (latest.current !== n) return;
        setError(e);
        await qc.invalidateQueries({ queryKey: keys.me }).catch(() => undefined);
        if (latest.current === n) setShown(null);
      },
    );
  };
  return (
    <div className={className}>
      <Toggle on={shown ?? me.data.user.aiLifePlan === true} onChange={flip} label={LIFE_PLAN_AI_SWITCH} hint={LIFE_PLAN_AI_HINT} />
      <ErrorLine e={error} className="mt-xs" />
    </div>
  );
}
