class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'square',
    gainPeak = 0.08
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  step() {
    this.playTone(110, 55, 0.07, 'triangle', 0.07);
  }

  turn() {
    this.playTone(220, 160, 0.04, 'sine', 0.04);
  }

  swing() {
    this.playTone(340, 110, 0.11, 'sawtooth', 0.06);
  }

  hitClean() {
    this.playTone(520, 180, 0.14, 'square', 0.09);
  }

  hitArmor() {
    this.playTone(150, 95, 0.12, 'triangle', 0.09);
  }

  sever() {
    this.playTone(680, 240, 0.18, 'sawtooth', 0.1);
    setTimeout(() => this.playTone(880, 440, 0.22, 'square', 0.08), 80);
  }

  dodge() {
    this.playTone(280, 520, 0.09, 'sine', 0.06);
  }

  playerHurt() {
    this.playTone(140, 55, 0.2, 'sawtooth', 0.11);
  }

  graftTick() {
    this.playTone(420, 620, 0.08, 'square', 0.05);
  }

  graftComplete() {
    this.playTone(330, 660, 0.14, 'square', 0.08);
    setTimeout(() => this.playTone(660, 990, 0.18, 'square', 0.08), 110);
  }

  siren() {
    this.playTone(440, 740, 0.28, 'sawtooth', 0.09);
    setTimeout(() => this.playTone(740, 440, 0.28, 'sawtooth', 0.09), 280);
  }

  buzzer() {
    this.playTone(130, 125, 0.65, 'sawtooth', 0.13);
  }

  drone() {
    this.playTone(600, 1100, 0.22, 'sine', 0.07);
  }
}

export const sfx = new SoundEngine();
