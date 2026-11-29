import { levelByValue, readFeelings, RELATIONSHIP_BY_KEY, type RelationshipKey } from '@kreators/shared';
import { useId, useRef, useState } from 'react';
import { api, errorText } from '../../lib/api';
import { useAuthed } from '../../lib/queries';
import { useAssistantModel } from '../../lib/store';
import { FIELD, SELECT_SM } from '../../lib/ui';
import { Button } from '../Button';
import { Fold } from '../Fold';

const listOf = (xs: readonly string[]) => (xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const levelName = (v: number) => levelByValue(v)?.name ?? '';

export interface OwnWordsProps {
  /** The relationships on the walk (never one set aside), in the seven's order. */
  relationships: readonly RelationshipKey[];
  /** Ticks the feelings the person said yes to, for that relationship, on every step of the walk. */
  onTick: (relationship: RelationshipKey, levels: readonly number[]) => void;
}

/**
 * The feelings reader on the map walk (2026-11-29, the fixer's review: the old map card's "Say it in your own words" went with it, which left
 * a documented feature and its paid route with no door). A closed fold: pick a relationship, say how it feels, and "Read my words" suggests
 * feelings by the rules (`readFeelings`, free, on the page); "Read with AI" shows only with a plan and a model that keeps nothing
 * (`POST /assistant/feelings`). Nothing is ticked until the person says yes, and the ticks land on the walk's own feelings.
 */
export function OwnWords({ relationships, onTick }: OwnWordsProps) {
  return (
    <Fold className="mt-sm" title="Say it in your own words">
      <OwnWordsBody relationships={relationships} onTick={onTick} />
    </Fold>
  );
}

function OwnWordsBody({ relationships, onTick }: OwnWordsProps) {
  const ids = useId();
  const [rel, setRel] = useState<RelationshipKey>(relationships[0] ?? 'self');
  const who = relationships.includes(rel) ? rel : (relationships[0] ?? 'self');
  const [words, setWords] = useState('');
  const [suggested, setSuggested] = useState<number[] | null>(null);
  const [readBy, setReadBy] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [done, setDone] = useState('');
  // "Read with AI": only with a plan and a model that keeps nothing. The rules stay the default and free.
  const status = useAuthed(['assistant'], api.assistantStatus);
  const picked = useAssistantModel((m) => m.model);
  const privateModels = (status.data?.connected ? status.data.models : []).filter((m) => m.private);
  const aiModel = privateModels.find((m) => m.id === picked) ?? privateModels[0] ?? null;
  const canAi = Boolean(aiModel && status.data && status.data.account.plan !== 'none' && status.data.account.total > 0);
  const [reading, setReading] = useState(false);
  // Yes and No go with the suggestion, so the keyboard's place goes back to the words, ready for another relationship.
  const box = useRef<HTMLTextAreaElement>(null);
  const back = () => requestAnimationFrame(() => box.current?.focus({ preventScroll: true }));
  const clear = () => {
    setSuggested(null);
    setReadBy(null);
    setNote('');
  };
  const readWithAi = async () => {
    if (!aiModel) return;
    setReading(true);
    setNote('');
    setDone('');
    try {
      const out = await api.readFeelingsAi({ text: words, relationship: who, model: aiModel.id });
      setSuggested(out.levels);
      setReadBy(out.model);
    } catch (e) {
      setNote(errorText(e, 'The AI could not read that. Tap Read my words instead.'));
    } finally {
      setReading(false);
    }
  };
  const name = RELATIONSHIP_BY_KEY[who].name;
  return (
    <div>
      <p className="m-0 text-subhead text-ink-soft">I read your words and suggest feelings. You choose which to tick. Read my words is free and stays on this page.</p>
      <label className="mt-sm block">
        <span className="block text-subhead font-semibold">Which relationship</span>
        <select
          value={who}
          onChange={(e) => {
            setRel(e.target.value as RelationshipKey);
            clear();
            setDone('');
          }}
          className={`mt-xs w-full ${SELECT_SM}`}
        >
          {relationships.map((k) => (
            <option key={k} value={k}>
              {RELATIONSHIP_BY_KEY[k].name}
            </option>
          ))}
        </select>
      </label>
      <label className="mt-sm block">
        <span className="block text-subhead font-semibold">How {name.toLowerCase()} feels for you</span>
        <textarea ref={box} value={words} onChange={(e) => setWords(e.target.value)} rows={2} maxLength={600} placeholder="Like: I get scared to call, but I keep trying" className={FIELD} />
      </label>
      <div className="mt-xs flex flex-wrap gap-xs">
        <Button
          type="button"
          variant="outline"
          disabled={words.trim().length < 3}
          onClick={() => {
            setSuggested(readFeelings(words));
            setReadBy(null);
            setNote('');
            setDone('');
          }}
        >
          Read my words
        </Button>
        {canAi && (
          <Button type="button" variant="outline" disabled={words.trim().length < 3 || reading} onClick={() => void readWithAi()}>
            {reading ? 'Reading' : 'Read with AI'}
          </Button>
        )}
      </div>
      {canAi && <p className="mt-xs m-0 text-caption text-ink-soft">Read with AI sends your words to {aiModel!.name}. Uses a few credits. The model keeps nothing.</p>}
      {note && (
        <p className="mt-xs m-0 text-subhead" role="alert">
          {note}
        </p>
      )}
      {/* One live line, in the page from the start, so the suggestion and the ticks are said when they come. */}
      <div id={`${ids}-said`} role="status" className={suggested || done ? 'mt-xs' : 'sr-only'}>
        {done ? (
          <p className="m-0 text-subhead">{done}</p>
        ) : suggested ? (
          suggested.length === 0 ? (
            <p className="m-0 text-subhead text-ink-soft">I could not find a feeling in that. Try words like scared, fine or grateful, or tick the feelings yourself.</p>
          ) : (
            <>
              <p className="m-0 text-subhead">
                For {name}, that sounds like {listOf(suggested.map(levelName))}. Is that right?
              </p>
              {readBy && <p className="m-0 text-caption text-ink-soft">Read with AI by {readBy}.</p>}
            </>
          )
        ) : null}
      </div>
      {suggested && suggested.length > 0 && !done && (
        <div className="mt-xs flex flex-wrap gap-xs">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              onTick(who, suggested);
              setDone(`Ticked ${listOf(suggested.map(levelName))} for ${name}. Change any of them on the map.`);
              setSuggested(null);
              setReadBy(null);
              back();
            }}
          >
            Yes, tick these
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              clear();
              back();
            }}
          >
            No, I will pick
          </Button>
        </div>
      )}
    </div>
  );
}
