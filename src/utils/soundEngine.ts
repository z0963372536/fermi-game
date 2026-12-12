export type BgmTheme = 'standard' | 'challenge' | 'hell';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private bgmPlaying: boolean = false;
  private bgmTheme: BgmTheme = 'challenge';
  private bgmTimer: number | null = null;
  private bgmMasterGain: GainNode | null = null;
  private bgmStep: number = 0;

  // 取得或初始化 AudioContext（需在玩家互動事件中呼叫）
  private getContext(): AudioContext | null {
    if (this.isMuted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.bgmMasterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.bgmMasterGain.gain.cancelScheduledValues(now);
      this.bgmMasterGain.gain.linearRampToValueAtTime(
        muted || !this.bgmPlaying ? 0.0001 : 0.75,
        now + 0.25
      );
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public isBgmPlaying(): boolean {
    return this.bgmPlaying;
  }

  public getBgmTheme(): BgmTheme {
    return this.bgmTheme;
  }

  public setBgmTheme(theme: BgmTheme): void {
    if (this.bgmTheme === theme) return;
    this.bgmTheme = theme;
    if (this.bgmPlaying) {
      this.stopBgm();
      this.startBgm(theme);
    }
  }

  public startBgm(theme?: BgmTheme): void {
    if (theme) {
      this.bgmTheme = theme;
    }
    if (this.bgmPlaying) return;
    const ctx = this.getContext();
    if (!ctx) return;

    this.bgmPlaying = true;
    if (!this.bgmMasterGain) {
      this.bgmMasterGain = ctx.createGain();
      this.bgmMasterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      this.bgmMasterGain.connect(ctx.destination);
    }

    const now = ctx.currentTime;
    this.bgmMasterGain.gain.cancelScheduledValues(now);
    this.bgmMasterGain.gain.linearRampToValueAtTime(
      this.isMuted ? 0.0001 : 0.75,
      now + 1.2
    );

    const themeConfigs: Record<
      BgmTheme,
      {
        stepMs: number;
        arpWave: OscillatorType;
        arpCutoff: number;
        arpGain: number;
        hasClockTick: boolean;
        bars: { bass: number[]; arp: number[] }[];
      }
    > = {
      // 標準宜居：放鬆溫暖的類星際效應管風琴／漂浮鋼琴 (Cmaj7 -> Fmaj7 -> Am9 -> G6)
      standard: {
        stepMs: 360,
        arpWave: 'sine',
        arpCutoff: 950,
        arpGain: 0.04,
        hasClockTick: false,
        bars: [
          {
            bass: [65.41, 98.0],
            arp: [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 392.0, 493.88],
          },
          {
            bass: [43.65, 65.41],
            arp: [220.0, 261.63, 349.23, 440.0, 349.23, 261.63, 329.63, 349.23],
          },
          {
            bass: [55.0, 82.41],
            arp: [220.0, 261.63, 329.63, 493.88, 329.63, 261.63, 293.66, 329.63],
          },
          {
            bass: [49.0, 73.42],
            arp: [246.94, 293.66, 329.63, 392.0, 329.63, 293.66, 329.63, 392.0],
          },
        ],
      },
      // 進階挑戰：既有經典類星際效應進行曲 (Am -> Fmaj7 -> C -> G6)
      challenge: {
        stepMs: 300,
        arpWave: 'triangle',
        arpCutoff: 1150,
        arpGain: 0.042,
        hasClockTick: false,
        bars: [
          {
            bass: [55.0, 82.41],
            arp: [220.0, 329.63, 246.94, 329.63, 261.63, 329.63, 246.94, 329.63],
          },
          {
            bass: [43.65, 65.41],
            arp: [220.0, 349.23, 246.94, 349.23, 261.63, 349.23, 220.0, 329.63],
          },
          {
            bass: [65.41, 98.0],
            arp: [196.0, 329.63, 220.0, 329.63, 246.94, 329.63, 261.63, 329.63],
          },
          {
            bass: [49.0, 73.42],
            arp: [196.0, 293.66, 220.0, 293.66, 246.94, 293.66, 329.63, 293.66],
          },
        ],
      },
      // 極限地獄：平緩深沉但充滿張力與宿命感的微光鐘錶進行 (Dm -> Bbmaj7 -> Gm7 -> A7sus4)
      hell: {
        stepMs: 330,
        arpWave: 'triangle',
        arpCutoff: 880,
        arpGain: 0.038,
        hasClockTick: true,
        bars: [
          {
            bass: [36.71, 55.0],
            arp: [146.83, 220.0, 164.81, 220.0, 174.61, 220.0, 164.81, 220.0],
          },
          {
            bass: [58.27, 87.31],
            arp: [146.83, 233.08, 174.61, 233.08, 220.0, 233.08, 174.61, 220.0],
          },
          {
            bass: [49.0, 73.42],
            arp: [146.83, 196.0, 174.61, 233.08, 196.0, 233.08, 174.61, 196.0],
          },
          {
            bass: [55.0, 82.41],
            arp: [146.83, 220.0, 164.81, 220.0, 196.0, 220.0, 164.81, 207.65],
          },
        ],
      },
    };

    const config = themeConfigs[this.bgmTheme];

    const tick = () => {
      if (!this.bgmPlaying || !this.ctx || !this.bgmMasterGain) return;
      if (this.isMuted) return;

      const t = this.ctx.currentTime;
      const barIdx = Math.floor(this.bgmStep / 8) % config.bars.length;
      const stepInBar = this.bgmStep % 8;
      const bar = config.bars[barIdx];

      // 每小節開頭觸發溫暖的管風琴／深空低音鋪墊
      if (stepInBar === 0) {
        bar.bass.forEach((freq, idx) => {
          if (!this.ctx || !this.bgmMasterGain) return;
          const osc = this.ctx.createOscillator();
          const filter = this.ctx.createBiquadFilter();
          const gain = this.ctx.createGain();

          osc.type = idx === 0 ? 'sawtooth' : 'triangle';
          osc.frequency.setValueAtTime(freq, t);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(this.bgmTheme === 'hell' ? 280 : 340, t);

          gain.gain.setValueAtTime(0.0001, t);
          gain.gain.linearRampToValueAtTime(idx === 0 ? 0.045 : 0.035, t + 0.95);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(this.bgmMasterGain);

          osc.start(t);
          osc.stop(t + 2.85);
        });
      }

      // 極限地獄模式：加入平緩穩定的「時間倒數」微弱滴答脈衝（類似米勒星配樂）
      if (config.hasClockTick && stepInBar % 2 === 0) {
        const tickOsc = this.ctx.createOscillator();
        const tickGain = this.ctx.createGain();
        tickOsc.type = 'sine';
        tickOsc.frequency.setValueAtTime(stepInBar % 4 === 0 ? 1050 : 780, t);
        tickGain.gain.setValueAtTime(0.015, t);
        tickGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
        tickOsc.connect(tickGain);
        tickGain.connect(this.bgmMasterGain);
        tickOsc.start(t);
        tickOsc.stop(t + 0.05);
      }

      // 極簡琶音脈衝
      const noteFreq = bar.arp[stepInBar];
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = config.arpWave;
      osc.frequency.setValueAtTime(noteFreq, t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(config.arpCutoff, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(config.arpGain, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.58);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmMasterGain);

      osc.start(t);
      osc.stop(t + 0.62);

      this.bgmStep += 1;
    };

    tick();
    this.bgmTimer = window.setInterval(tick, config.stepMs);
  }

  public stopBgm(): void {
    this.bgmPlaying = false;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.bgmMasterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.bgmMasterGain.gain.cancelScheduledValues(now);
      this.bgmMasterGain.gain.linearRampToValueAtTime(0.0001, now + 0.4);
    }
  }

  public toggleBgm(theme?: BgmTheme): boolean {
    if (this.bgmPlaying) {
      this.stopBgm();
      return false;
    }
    this.startBgm(theme);
    return true;
  }

  // 1. 按鈕懸停 / 終端機微弱滴答聲
  public playTick(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.exponentialRampToValueAtTime(600, now + 0.03);

    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.035);
  }

  // 2. 深空電磁波脈衝（音高會隨訊號進度 0~100% 逐漸升高）
  public playSignalPulse(signalProgress: number = 20): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    // 基礎頻率隨進度從 320Hz 提升至 880Hz
    const baseFreq = 320 + (signalProgress / 100) * 560;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + 0.28);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.46);
  }

  // 3. 機率賭注檢定成功（清脆雙音和弦上升）
  public playGambleSuccess(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startTime = now + idx * 0.065;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.12, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.25);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + 0.26);
    });
  }

  // 4. 危險警報 / 賭注失敗（低頻鋸齒波雙連響）
  public playCrisisAlert(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    [0, 0.16].forEach((offset) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(155, now + offset);
      osc.frequency.linearRampToValueAtTime(110, now + offset + 0.13);

      // 低通濾波器讓鋸齒波聽起來更像深沉的船艙警報，不會太刺耳
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(650, now + offset);

      gain.gain.setValueAtTime(0.16, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + offset);
      osc.stop(now + offset + 0.15);
    });
  }

  // 5. 文明滅絕（大過濾器降臨：深沉頻率墜落與白噪音靜電消散）
  public playExtinction(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 低頻電源切斷音效
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 1.4);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.55);

    // 宇宙背景白噪音消散（模擬無線電訊號斷線）
    const bufferSize = ctx.sampleRate * 1.2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(900, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.08, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + 1.25);
  }

  // 6. 勝利：跨越靜默（宇宙氫線共鳴和弦）
  public playVictoryBeacon(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // 具科幻神聖感的五度＋九度開放和弦 (C4, G4, D5, E5, B5)
    const chord = [261.63, 392.0, 587.33, 659.25, 987.77];

    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + i * 0.12;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 2.2);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + 2.25);
    });
  }
}

export const soundEngine = new SoundEngine();