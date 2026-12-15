let audioCtx = null;

function getAudioContext() {
  if (typeof window === "undefined") {
    return null;
  }

  const AudioContextCtor =
    window.AudioContext || window["webkitAudioContext"];

  if (!AudioContextCtor) {
    return null;
  }

  if (!audioCtx) {
    audioCtx = new AudioContextCtor();
  }

  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }

  return audioCtx;
}

function playTone({
  startFreq,
  endFreq = startFreq,
  duration = 0.08,
  gain = 0.05,
  type = "sine",
  delay = 0,
}) {
  try {
    const ctx = getAudioContext();
    if (!ctx) {
      return;
    }

    const now = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== startFreq) {
      oscillator.frequency.exponentialRampToValueAtTime(
        endFreq,
        now + duration,
      );
    }

    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.exponentialRampToValueAtTime(gain, now + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.start(now);
    oscillator.stop(now + duration + 0.01);
  } catch {
    // Ignore audio playback errors
  }
}

export function playOpenSound() {
  playTone({
    startFreq: 420,
    endFreq: 600,
    duration: 0.06,
    gain: 0.035,
    type: "sine",
  });
}

export function playSendSound() {
  playTone({
    startFreq: 500,
    endFreq: 760,
    duration: 0.075,
    gain: 0.05,
    type: "sine",
  });
}

export function playReceiveSound() {
  playTone({
    startFreq: 620,
    duration: 0.09,
    gain: 0.045,
    type: "sine",
    delay: 0,
  });
  playTone({
    startFreq: 840,
    duration: 0.12,
    gain: 0.045,
    type: "sine",
    delay: 0.075,
  });
}

export function playTypingTick() {
  const jitter = (Math.random() - 0.5) * 140;
  playTone({
    startFreq: 980 + jitter,
    endFreq: 640,
    duration: 0.022,
    gain: 0.02,
    type: "triangle",
  });
}
