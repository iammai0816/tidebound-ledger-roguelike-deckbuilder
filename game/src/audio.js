// Tiny synthesized sound: no audio files, everything is WebAudio oscillators
// shaped like water, paper and brass. Sound starts on the first click.
let ctx = null;
export function wakeAudio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}
function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
export const sfx = {
  card: () => tone(620, 0.12, 'triangle', 0.05, 240),
  hit: () => { tone(180, 0.16, 'sawtooth', 0.07, -110); tone(90, 0.2, 'sine', 0.09, -40); },
  block: () => tone(340, 0.14, 'square', 0.035, 60),
  hurt: () => tone(140, 0.25, 'sawtooth', 0.08, -70),
  coin: () => { tone(1180, 0.09, 'sine', 0.05); setTimeout(() => tone(1560, 0.14, 'sine', 0.05), 70); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.07), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.07), i * 170)),
  turn: () => tone(440, 0.1, 'sine', 0.04, -80),
};
