import { CircuitId } from './types';

/**
 * Pure Web Audio API cheerful cosmic synthesizer and sound effects engine.
 * Zero external audio files — works offline and unlocks cleanly on first user interaction.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private currentMode: 'idle' | 'race' | 'star' | 'podium' = 'idle';
  private currentCircuit: CircuitId = 'rainbow';

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean) {
    this.muted = mute;
    if (mute) {
      this.stopMusic();
    } else {
      this.ensureContext();
      if (this.currentMode !== 'idle') {
        this.startMusic(this.currentMode, this.currentCircuit);
      }
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.12,
    delay = 0,
    slideTo?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playCoin() {
    this.playTone(987.77, 0.08, 'sine', 0.14, 0); // B5
    this.playTone(1318.51, 0.18, 'sine', 0.14, 0.07); // E6
  }

  public playStarBit() {
    const notes = [880, 1046.5, 1174.66, 1318.51, 1567.98];
    const base = notes[Math.floor(Math.random() * notes.length)];
    this.playTone(base, 0.12, 'triangle', 0.12, 0, base * 1.25);
    this.playTone(base * 1.5, 0.14, 'sine', 0.09, 0.04);
  }

  public playQuestionBox() {
    const arp = [523.25, 659.25, 783.99, 1046.5];
    arp.forEach((f, i) => {
      this.playTone(f, 0.09, 'square', 0.06, i * 0.045);
    });
  }

  public playPowerReady() {
    this.playTone(783.99, 0.09, 'triangle', 0.14, 0);
    this.playTone(1046.5, 0.2, 'triangle', 0.16, 0.08);
  }

  public playTurbo() {
    this.playTone(220, 0.35, 'sawtooth', 0.08, 0, 880);
    this.playTone(440, 0.42, 'triangle', 0.12, 0.05, 1320);
  }

  public playLaunchStar() {
    // Iconic Mario-Galaxy-like cosmic twinkle whoosh
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.16, 'sine', 0.12, idx * 0.045);
    });
    this.playTone(300, 0.55, 'triangle', 0.09, 0, 1180);
  }

  public playShellShoot() {
    this.playTone(640, 0.18, 'square', 0.09, 0, 220);
    this.playTone(960, 0.14, 'triangle', 0.1, 0.02, 420);
  }

  public playEnemyZap() {
    this.playTone(520, 0.1, 'square', 0.08, 0, 1040);
    this.playTone(780, 0.16, 'triangle', 0.12, 0.06, 1560);
  }

  public playBossHit() {
    this.playTone(180, 0.24, 'sawtooth', 0.12, 0, 90);
    this.playTone(660, 0.14, 'triangle', 0.11, 0.06, 1200);
    this.playTone(880, 0.18, 'sine', 0.11, 0.13);
  }

  public playBump() {
    // Gentle comical boing (not harsh or scary for a 6-year-old)
    this.playTone(340, 0.18, 'sine', 0.15, 0, 150);
    this.playTone(220, 0.16, 'triangle', 0.12, 0.08, 390);
  }

  public playWarningBeep() {
    this.playTone(880, 0.09, 'square', 0.06, 0);
    this.playTone(1174.66, 0.09, 'square', 0.06, 0.12);
  }

  public playCountdown(isGo: boolean) {
    if (isGo) {
      this.playTone(587.33, 0.09, 'triangle', 0.14, 0);
      this.playTone(880, 0.12, 'triangle', 0.16, 0.06);
      this.playTone(1174.66, 0.34, 'triangle', 0.18, 0.12);
    } else {
      this.playTone(440, 0.16, 'triangle', 0.14, 0);
    }
  }

  public playLapComplete() {
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    fanfare.forEach((f, idx) => {
      this.playTone(f, idx === fanfare.length - 1 ? 0.3 : 0.1, 'triangle', 0.13, idx * 0.08);
    });
  }

  public playVictoryFanfare() {
    const notes: Array<[number, number, number]> = [
      [523.25, 0.0, 0.13],
      [659.25, 0.12, 0.13],
      [783.99, 0.24, 0.13],
      [1046.5, 0.36, 0.24],
      [880.0, 0.6, 0.14],
      [987.77, 0.74, 0.14],
      [1046.5, 0.9, 0.48],
    ];
    for (const [freq, delay, dur] of notes) {
      this.playTone(freq, dur, 'triangle', 0.15, delay);
      this.playTone(freq * 0.5, dur, 'sine', 0.09, delay);
    }
  }

  public playButtonClick() {
    this.playTone(660, 0.06, 'sine', 0.09, 0, 880);
  }

  public startMusic(mode: 'race' | 'star' | 'podium', circuit: CircuitId) {
    this.currentMode = mode;
    this.currentCircuit = circuit;
    this.stopMusicTimerOnly();
    if (this.muted) return;

    this.ensureContext();
    this.bgmStep = 0;

    // Bright upbeat galaxy melodies per circuit
    const melodies: Record<CircuitId, number[]> = {
      rainbow: [
        523.25, 659.25, 783.99, 1046.5, 987.77, 783.99, 659.25, 783.99,
        587.33, 698.46, 880.0, 1174.66, 1046.5, 880.0, 783.99, 659.25,
      ],
      luma: [
        659.25, 783.99, 1046.5, 987.77, 880.0, 783.99, 659.25, 523.25,
        587.33, 783.99, 987.77, 1174.66, 1046.5, 987.77, 783.99, 659.25,
      ],
      bowser: [
        392.0, 466.16, 523.25, 587.33, 523.25, 466.16, 392.0, 349.23,
        440.0, 523.25, 587.33, 698.46, 659.25, 587.33, 523.25, 466.16,
      ],
    };

    const starMelody = [
      783.99, 987.77, 1174.66, 1567.98, 1174.66, 987.77, 880.0, 1046.5,
      1318.51, 1567.98, 1318.51, 1046.5,
    ];

    const podiumMelody = [
      523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33,
    ];

    const intervalMs = mode === 'star' ? 125 : mode === 'podium' ? 240 : circuit === 'bowser' ? 185 : 195;

    this.bgmTimer = window.setInterval(() => {
      if (this.muted) return;
      const list = mode === 'star' ? starMelody : mode === 'podium' ? podiumMelody : melodies[circuit];
      const note = list[this.bgmStep % list.length];
      const bass = note * 0.25;

      if (mode === 'star') {
        this.playTone(note, 0.1, 'square', 0.045, 0);
        this.playTone(bass * 2, 0.1, 'triangle', 0.045, 0);
      } else if (mode === 'podium') {
        this.playTone(note, 0.2, 'triangle', 0.055, 0);
        if (this.bgmStep % 2 === 0) {
          this.playTone(bass * 2, 0.22, 'sine', 0.045, 0);
        }
      } else {
        this.playTone(note, 0.14, 'triangle', 0.05, 0);
        if (this.bgmStep % 2 === 0) {
          this.playTone(bass, 0.16, 'sine', 0.055, 0);
        }
      }
      this.bgmStep++;
    }, intervalMs);
  }

  private stopMusicTimerOnly() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public stopMusic() {
    this.currentMode = 'idle';
    this.stopMusicTimerOnly();
  }
}

export const soundEngine = new SoundEngine();
