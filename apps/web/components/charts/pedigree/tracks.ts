export interface Span {
  key: string;
  from: number;
  to: number;
}

/**
 * Lines that would lie on top of each other get different tracks, 0 first. A track is one of several parallel lines.
 * "gap" is the distance that two spans need to share a track. A negative number lets them overlap a little.
 */
export function assignTracks(spans: Span[], gap: number): Map<string, number> {
  const tracks = new Map<string, number>();
  for (const span of spans) {
    const taken = new Set(
      spans
        .filter((other) => Math.max(span.from, other.from) - Math.min(span.to, other.to) < gap)
        .map((other) => tracks.get(other.key))
    );
    let track = 0;
    while (taken.has(track)) track++;
    tracks.set(span.key, track);
  }
  return tracks;
}
