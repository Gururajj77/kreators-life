/**
 * A chart's numbers in plain words, for its label. AreaLine and PillBars are one picture to a screen reader (role="img"), so their
 * label is all it hears: "Hours of sleep by day: Mo 7, Tu none, We 6.5". Imported only by screens that download when opened, never by
 * Home, Daily or Charts.tsx, so the first download never carries it.
 */
type Value = number | null | undefined;

const plain = (v: number): string => String(Math.round(v * 10) / 10);

const counted = (v: Value): v is number => typeof v === 'number' && Number.isFinite(v);

/** Each bar by its label: "Mo 7, Tu none, We 6.5". */
export function barWords(labels: readonly string[], values: readonly Value[], fmt: (v: number) => string = plain): string {
  return values.map((v, i) => `${labels[i] ?? ''} ${counted(v) ? fmt(v) : 'none'}`.trim()).join(', ');
}

/**
 * A line in one sentence: "12 of 30 logged, lowest 5, highest 8.5, latest 7", or "" when nothing is logged (the chart then says its
 * own empty words). A series that fills empty days with 0 passes `values.map((v) => v || null)`, so a 0 is not counted as logged.
 */
export function lineWords(values: readonly Value[], fmt: (v: number) => string = plain, word = 'logged'): string {
  const got = values.filter(counted);
  if (got.length === 0) return '';
  const low = Math.min(...got);
  const high = Math.max(...got);
  const last = got[got.length - 1]!;
  return `${got.length} of ${values.length} ${word}, lowest ${fmt(low)}, highest ${fmt(high)}, latest ${fmt(last)}`;
}
