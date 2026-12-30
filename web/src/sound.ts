let muted = false;
let ctx: AudioContext | null = null;

export function setMuted(value: boolean): void {
  muted = value;
}

function getContext(): AudioContext | null {
  if (muted) return null;
  if (!ctx) {
    const AudioCtor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    ctx = new AudioCtor();
  }
  if (ctx.state === "suspended") {
    void ctx.resume();
  }
  return ctx;
}

/** Plays a short synthesized tone. No audio assets — just a couple of oscillators. */
function tone(frequencies: number[], durationMs: number, type: OscillatorType = "sine", gain = 0.08): void {
  const audio = getContext();
  if (!audio) return;

  const now = audio.currentTime;
  const stepDuration = durationMs / 1000 / frequencies.length;

  frequencies.forEach((freq, i) => {
    const osc = audio.createOscillator();
    const gainNode = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;

    const start = now + i * stepDuration;
    const end = start + stepDuration;
    gainNode.gain.setValueAtTime(gain, start);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(gainNode);
    gainNode.connect(audio.destination);
    osc.start(start);
    osc.stop(end);
  });
}

export const sound = {
  click: () => tone([440], 60, "triangle", 0.05),
  move: () => tone([392], 90, "sine", 0.07),
  capture: () => tone([523, 659], 140, "square", 0.06),
  win: () => tone([523, 659, 784, 1046], 420, "triangle", 0.08),
  lose: () => tone([392, 330, 262], 420, "sine", 0.08),
};
