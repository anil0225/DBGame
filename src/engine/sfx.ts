/**
 * Zero-asset Web Audio synthesizer for crisp interactive feedback.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(val: boolean) {
    this.enabled = val;
  }

  public unlock() {
    this.getContext();
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.055,
    delay = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public click() {
    this.tone(540, 0.06, 'triangle', 0.04);
  }

  public step() {
    this.tone(420, 0.08, 'sine', 0.045);
    this.tone(630, 0.09, 'triangle', 0.035, 0.04);
  }

  public run() {
    this.tone(360, 0.07, 'sine', 0.04);
    this.tone(540, 0.08, 'triangle', 0.04, 0.05);
  }

  public success() {
    this.tone(523.25, 0.13, 'triangle', 0.055, 0);
    this.tone(659.25, 0.13, 'triangle', 0.055, 0.07);
    this.tone(783.99, 0.2, 'sine', 0.065, 0.14);
  }

  public bossHit() {
    this.tone(320, 0.11, 'sawtooth', 0.05, 0);
    this.tone(640, 0.14, 'triangle', 0.06, 0.06);
  }

  public bossVictory() {
    this.tone(440, 0.12, 'triangle', 0.06, 0);
    this.tone(554.37, 0.12, 'triangle', 0.06, 0.09);
    this.tone(659.25, 0.14, 'triangle', 0.06, 0.18);
    this.tone(880, 0.3, 'sine', 0.075, 0.27);
  }

  public error() {
    this.tone(210, 0.14, 'sawtooth', 0.045, 0);
    this.tone(165, 0.18, 'sawtooth', 0.045, 0.1);
  }
}

export const sfx = new SoundEngine();
