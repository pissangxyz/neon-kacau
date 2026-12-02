// NEON KACAU — audio.js
// All sound is synthesized with WebAudio: no audio files, nothing fetched.
// Short blips for shots, kills and pickups, a low bass pulse as the BGM,
// and a mute toggle. Everything is guarded: no context, no crash.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let bgmTimer = null;
  let bgmStep = 0;
  const BASS = [55, 55, 65.41, 49];

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, seconds, type, gainValue, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + seconds);
      gain.gain.setValueAtTime(gainValue, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + seconds);
      osc.connect(gain).connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + seconds);
    } catch {
      // Sound is garnish; never let it break the game.
    }
  }

  function noise(seconds, gainValue) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const len = Math.floor(ac.sampleRate * seconds);
      const buffer = ac.createBuffer(1, len, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      src.buffer = buffer;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(gainValue, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + seconds);
      src.connect(gain).connect(ac.destination);
      src.start();
    } catch {
      // Ignore.
    }
  }

  return {
    unlock() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    },
    shoot() {
      tone(880, 0.07, 'square', 0.05, 440);
    },
    kill() {
      noise(0.18, 0.22);
      tone(220, 0.16, 'sawtooth', 0.12, 55);
    },
    hurt() {
      tone(160, 0.3, 'sawtooth', 0.2, 40);
      noise(0.25, 0.2);
    },
    pickup() {
      tone(660, 0.09, 'sine', 0.14, 990);
      tone(990, 0.12, 'sine', 0.1, 1320);
    },
    wave() {
      tone(330, 0.12, 'triangle', 0.12, 660);
      tone(495, 0.14, 'triangle', 0.1, 990);
    },
    rage() {
      tone(110, 0.4, 'sawtooth', 0.18, 440);
    },
    over() {
      tone(392, 0.25, 'triangle', 0.14, 196);
      tone(294, 0.4, 'triangle', 0.14, 98);
    },
    startBgm() {
      if (bgmTimer) return;
      bgmTimer = window.setInterval(() => {
        if (muted) return;
        const freq = BASS[bgmStep % BASS.length];
        bgmStep += 1;
        tone(freq, 0.22, 'triangle', 0.07);
      }, 240);
    },
    stopBgm() {
      if (bgmTimer) {
        window.clearInterval(bgmTimer);
        bgmTimer = null;
      }
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
  };
}
