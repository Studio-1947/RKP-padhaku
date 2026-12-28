// Short synthesized plucks, so the kiosk needs no sound files. Only ever called
// from a touch handler, which also satisfies browser autoplay rules.
let context: AudioContext | null = null;

const SCALE = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99, 880];

export function pluck(step: number, volume = 0.16) {
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume();
    const now = context.currentTime;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
    gain.connect(context.destination);
    const base = SCALE[((step % SCALE.length) + SCALE.length) % SCALE.length];
    [1, 2.01].forEach((ratio, index) => {
      const oscillator = context!.createOscillator();
      oscillator.type = index ? "sine" : "triangle";
      oscillator.frequency.value = base * ratio;
      oscillator.connect(gain);
      oscillator.start(now);
      oscillator.stop(now + 1.15);
    });
  } catch { /* sound is decoration only */ }
}
