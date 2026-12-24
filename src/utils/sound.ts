/**
 * Offline Web Audio API synthesized chime for Pomodoro session transitions.
 * Zero external audio assets required.
 */
export function playCompletionChime(kind: 'focus' | 'break' = 'focus'): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = kind === 'focus' ? [523.25, 659.25, 783.99] : [440, 554.37];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.65);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.7);
    });

    window.setTimeout(() => {
      ctx.close().catch(() => undefined);
    }, 1500);
  } catch {
    // Ignore audio errors when autoplay is blocked
  }
}

export function triggerStudyNotification(title: string, body: string): void {
  try {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification(title, {
        body,
        icon: './pwa-192x192.png',
        silent: true,
      });
    }
  } catch {
    // Ignore notification restrictions in sandboxed environments
  }
}
