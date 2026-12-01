class TycoonSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicEnabled = true;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicStep = 0;

  public setMuted(m: boolean): void {
    this.muted = m;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (!enabled) {
      this.stopMusic();
    } else {
      this.startMusic();
    }
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private ensureSfxCtx(): AudioContext | null {
    if (this.muted) return null;
    return this.getContext();
  }

  public startMusic(): void {
    if (!this.musicEnabled || typeof window === 'undefined') return;
    if (this.musicTimer) return;

    // Gentle downtempo real-estate tycoon ambient loop (Cmaj9 -> Am9 -> Fmaj7 -> G6)
    const chords = [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 392.0],
    ];
    const melody = [523.25, 659.25, 587.33, 493.88, 440.0, 523.25, 587.33, 392.0];

    const playStep = () => {
      if (!this.musicEnabled) return;
      const ctx = this.getContext();
      if (!ctx || ctx.state !== 'running') return;

      const now = ctx.currentTime;
      const chordIdx = Math.floor(this.musicStep / 4) % chords.length;
      const beatInBar = this.musicStep % 4;

      if (beatInBar === 0) {
        chords[chordIdx].forEach((freq) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.022, now + 0.15);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + 2.1);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 2.15);
        });
      }

      // Soft melodic marimba/bell accent
      const melFreq = melody[this.musicStep % melody.length];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(melFreq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.016, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.6);

      this.musicStep += 1;
    };

    this.musicTimer = setInterval(playStep, 600);
  }

  public stopMusic(): void {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public unlockAndStartMusic(): void {
    const ctx = this.getContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().then(() => {
        if (this.musicEnabled) this.startMusic();
      });
    } else if (this.musicEnabled) {
      this.startMusic();
    }
  }

  public playCashIn(): void {
    const ctx = this.ensureSfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [880, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.055);
      gain.gain.setValueAtTime(0.09, now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.17);
    });
  }

  public playPurchase(): void {
    const ctx = this.ensureSfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.05);
      gain.gain.setValueAtTime(0.11, now + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.05);
      osc.stop(now + idx * 0.05 + 0.22);
    });
  }

  public playBid(): void {
    const ctx = this.ensureSfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.07);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playLevelUp(): void {
    const ctx = this.ensureSfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.065);
      gain.gain.setValueAtTime(0.12, now + idx * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.065 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.065);
      osc.stop(now + idx * 0.065 + 0.3);
    });
  }

  public playGiftOpen(): void {
    const ctx = this.ensureSfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.05);
      gain.gain.setValueAtTime(0.1, now + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.05);
      osc.stop(now + idx * 0.05 + 0.27);
    });
  }

  public playArcadeVoice(
    kind: 'arrival' | 'fever' | 'target' | 'combo' | 'milestone' | 'alert',
    announcementText: string
  ): void {
    if (typeof window !== 'undefined' && announcementText) {
      window.dispatchEvent(
        new CustomEvent('tycoon:announcement', {
          detail: { kind, text: announcementText },
        })
      );
    }

    const ctx = this.ensureSfxCtx();
    if (ctx) {
      const now = ctx.currentTime;
      const patternMap: Record<typeof kind, number[]> = {
        arrival: [523.25, 659.25, 783.99, 1046.5],
        fever: [587.33, 783.99, 987.77, 1174.66, 1567.98],
        target: [659.25, 880, 1174.66, 1318.51],
        combo: [440, 554.37, 659.25, 880],
        milestone: [523.25, 783.99, 1046.5, 1318.51],
        alert: [440, 349.23, 440],
      };
      const seq = patternMap[kind];
      seq.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = kind === 'fever' || kind === 'alert' ? 'sawtooth' : 'square';
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(900 + idx * 240, now + idx * 0.06);
        filter.Q.setValueAtTime(3.2, now + idx * 0.06);
        gain.gain.setValueAtTime(0.065, now + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.16);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.17);
      });
    }

    if (
      !this.muted &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined'
    ) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(announcementText);
        utter.lang = 'id-ID';
        utter.rate = 1.08;
        utter.pitch = 1.12;
        utter.volume = 0.55;
        window.speechSynthesis.speak(utter);
      } catch {
        // Abaikan jika SpeechSynthesis diblokir perangkat
      }
    }
  }
}

export const tycoonSound = new TycoonSoundEngine();
