// Seeded randomness: every run is reproducible from its seed, and the
// screenshot scenes use fixed seeds so they render the same game each time.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  const next = () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    shuffle(arr) {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    sample(arr, n) { return this.shuffle(arr).slice(0, n); },
  };
}
export const seedFromUrl = () => {
  const q = new URLSearchParams(location.search);
  return Number(q.get('seed')) || Math.floor(Math.random() * 1e9);
};
