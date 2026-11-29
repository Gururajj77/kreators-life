import { CONSENT_PURPOSES, NO_CONSENT } from '@kreators/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { api, type LegalState } from '../lib/api';
import { useConsent } from '../lib/consent';
import { useSession } from '../lib/store';
import { Button } from './Button';

/** The site a video comes from, for the words on the card. */
export function embedHost(url: string): string {
  return /vimeo/i.test(url) ? 'Vimeo' : 'YouTube';
}

/**
 * A video from another site waits for a tap until the person says yes to videos in their privacy choices. Until then the other site
 * sees nothing: no request goes to it. "Play" loads this one video; "Always show videos" saves the choice for good.
 */
export function EmbedGate({ url, title, children, className = '', quiet = false }: { url: string; title: string; children: ReactNode; className?: string; /** Play is outline, for a gate that is not the first on its screen. */ quiet?: boolean }) {
  const allowed = useConsent((s) => s.choices.embeds);
  const [once, setOnce] = useState(false);
  const token = useSession((s) => s.token);
  const qc = useQueryClient();
  const box = useRef<HTMLDivElement>(null);
  // The pressed button goes with the gate, so the keyboard's place moves into the player that takes its place (its iframe has a title).
  // Each caller wraps one gate in its own figure, so the player is the one in the gate's parent, kept at the press. It moves only for the
  // gate whose own button was pressed, since a yes to videos opens every gate on the screen at once, and only once the player is drawn,
  // which for "Always show videos" can be after the account's answer is read.
  const pressed = useRef(false);
  const holder = useRef<HTMLElement | null>(null);
  const press = () => {
    pressed.current = true;
    holder.current = box.current?.parentElement ?? null;
  };
  const always = useMutation({
    // Only the video choice changes, on top of this person's own answer. Signed in, that is the account's answer, never the device's copy,
    // which may be an earlier account's on a shared device; with none yet, only an answer given here as a visitor (`own`) counts, as the
    // privacy card hands it to the account. Signed out, the device's copy counts only while it is this visitor's own, and the tap is marked
    // own, so it reaches the account they make next and no one else's.
    mutationFn: async () => {
      const s = useConsent.getState();
      const mine = s.own ? s.choices : NO_CONSENT;
      if (!token) {
        s.keep({ ...mine, embeds: true }, true);
        return;
      }
      const cur = qc.getQueryData<LegalState>(['legal']) ?? (await api.legal());
      const next = { ...(cur.decided ? cur.consent : mine), embeds: true };
      useConsent.getState().keep(next);
      await api.saveConsent(next, 'popup');
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['legal'] }),
    onError: () => {
      // Nothing changed here, so a later yes from somewhere else does not pull the keyboard to this video.
      if (!useConsent.getState().choices.embeds) pressed.current = false;
    },
  });
  useEffect(() => {
    if (!pressed.current || !(allowed || once)) return;
    pressed.current = false;
    holder.current?.querySelector<HTMLElement>('iframe, video')?.focus({ preventScroll: true });
  }, [allowed, once]);
  if (allowed || once) return <>{children}</>;
  const host = embedHost(url);
  const line = CONSENT_PURPOSES.find((p) => p.key === 'embeds')?.line ?? '';
  return (
    // Named by its video, so a lesson with several gates says which video each Play is for.
    <div ref={box} role="group" aria-label={title || `Video from ${host}`} className={`flex aspect-video w-full flex-col items-center justify-center gap-xs rounded-tile bg-paper p-md text-center ${className}`}>
      <p className="m-0 text-headline">{title || `Video from ${host}`}</p>
      <p className="m-0 max-w-[420px] text-caption text-ink-soft">This video is hosted by {host}, which sees your visit once it loads. {line}</p>
      <div className="mt-xs flex flex-wrap justify-center gap-xs">
        <Button size="sm" variant={quiet ? 'outline' : 'primary'} onClick={() => { press(); setOnce(true); }}>
          Play this video
        </Button>
        <Button size="sm" variant="outline" onClick={() => { press(); always.mutate(); }} disabled={always.isPending}>
          Always show videos
        </Button>
      </div>
    </div>
  );
}
