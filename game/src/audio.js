// Sound, synthesized with WebAudio: no audio files, nothing to load. A tiny
// helper plays short blips and sweeps; the game calls it for jumps, pickups,
// hits, the farmer's yell and the win fanfare. M starts muted; the context is
// created on the first user gesture, as browsers require.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        context = new AC();
      } catch {
        context = null;
      }
    }
    if (context !== null && context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (ac === null) return;
    const t0 = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },
    jump() { tone(280, 0.16, 'sine', 0.18, 620); },
    dash() { tone(500, 0.12, 'sawtooth', 0.08, 900); },
    corn() { tone(880, 0.09, 'sine', 0.16); tone(1318, 0.12, 'sine', 0.14); },
    pie() { tone(660, 0.1, 'triangle', 0.18); tone(880, 0.1, 'triangle', 0.18); tone(1320, 0.16, 'triangle', 0.16); },
    hit() { tone(160, 0.25, 'sawtooth', 0.22, 60); },
    yell() { tone(220, 0.3, 'square', 0.12, 440); tone(330, 0.25, 'square', 0.1, 550); },
    stumble() { tone(120, 0.18, 'triangle', 0.2, 70); },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => {
        setTimeout(() => tone(f, 0.22, 'triangle', 0.18), i * 130);
      });
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => {
        setTimeout(() => tone(f, 0.3, 'sawtooth', 0.12), i * 170);
      });
    },
  };
}
