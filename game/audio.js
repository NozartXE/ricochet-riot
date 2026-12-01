// Audio: WebAudio bleeps, synthesised, no audio files. A short metallic
// clank for a wall bounce, a thock for firing, a crunch for a kill, a low
// buzz for the player's death and a two-note horn for a new wave.
// The context is created on the first user gesture; M mutes.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function blip(freq, endFreq, duration, type, gainValue, delay) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const when = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), when + duration);
    gain.gain.setValueAtTime(gainValue, when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(when);
    osc.stop(when + duration + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    shoot() { blip(620, 240, 0.07, 'square', 0.05); },
    bounce() { blip(1180, 900, 0.05, 'triangle', 0.06); },
    kill() { blip(320, 60, 0.16, 'sawtooth', 0.09); blip(140, 50, 0.12, 'square', 0.05, 0.02); },
    hurt() { blip(180, 40, 0.35, 'sawtooth', 0.12); },
    wave() { blip(220, 220, 0.12, 'square', 0.06); blip(330, 330, 0.18, 'square', 0.06, 0.12); },
    over() { blip(160, 38, 0.7, 'sawtooth', 0.1); },
  };
}
