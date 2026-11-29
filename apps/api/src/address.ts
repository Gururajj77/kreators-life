/**
 * The address a per-address count keys on (2026-11-29). An IPv4 address is itself. An IPv6 address is its /64, the block a home line, a phone
 * network or a server is given whole, so a sender cannot take a fresh address for every request and start every count again; people on one /64
 * share an allowance, as people behind one IPv4 address already do. An IPv4 address written the IPv6 way (::ffff:203.0.113.9) is that IPv4
 * address. Anything that does not read as an address ('local', a list from X-Forwarded-For) is kept as it came. Only limits use it: a click's
 * hash in routes/go.ts keeps the whole address. No imports, so the smoke script loads it with Node's strip-types.
 */
export function addressKey(raw: string): string {
  const text = raw.trim().toLowerCase().replace(/%[^%]*$/, '');
  if (!text.includes(':')) return raw;
  const groups = ipv6Groups(text);
  if (!groups) return raw;
  if (groups.slice(0, 5).every((g) => g === 0) && groups[5] === 0xffff) {
    const [hi = 0, lo = 0] = groups.slice(6);
    return `${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`;
  }
  return `${groups.slice(0, 4).map((g) => g.toString(16)).join(':')}::/64`;
}

/** The eight 16-bit groups of an IPv6 address, '::' filled in and a dotted IPv4 tail read as two groups; null when it is not one. */
function ipv6Groups(text: string): number[] | null {
  let rest = text;
  const tail: number[] = [];
  const dotted = /^(.*:)(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(rest);
  if (dotted) {
    const quad = dotted.slice(2, 6).map(Number);
    if (quad.some((n) => n > 255)) return null;
    tail.push(((quad[0] ?? 0) << 8) | (quad[1] ?? 0), ((quad[2] ?? 0) << 8) | (quad[3] ?? 0));
    const head = dotted[1] ?? '';
    rest = head.endsWith('::') ? head : head.slice(0, -1);
  }
  const halves = rest.split('::');
  if (halves.length > 2) return null;
  const partsOf = (half: string): string[] => (half === '' ? [] : half.split(':'));
  const front = partsOf(halves[0] ?? '');
  const back = halves.length === 2 ? partsOf(halves[1] ?? '') : [];
  const named = front.length + back.length + tail.length;
  if (halves.length === 2 ? named > 7 : named !== 8) return null;
  const hex = [...front, ...back];
  if (!hex.every((g) => /^[0-9a-f]{1,4}$/.test(g))) return null;
  const read = (list: string[]) => list.map((g) => parseInt(g, 16));
  return [...read(front), ...Array<number>(8 - named).fill(0), ...read(back), ...tail];
}
