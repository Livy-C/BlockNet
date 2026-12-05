type Preset = "drone" | "blip" | "heartbeat" | "tone";

type PlayOptions = { freq?: number; gain?: number };

/**
 * Tiny procedural sound layer: no audio files to ship, license or lose,
 * and every effect is generated on a WebAudio graph.
 */
class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;

  get unlocked(): boolean {
    return this.ctx !== null && this.ctx.state === "running";
  }

  unlock(): void {
    if (typeof window === "undefined") return;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    if (!this.ctx) {
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.6;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  play(preset: Preset, options: PlayOptions = {}): void {
    if (!this.ctx) this.unlock();
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    if (ctx.state === "suspended") void ctx.resume();

    const now = ctx.currentTime;
    switch (preset) {
      case "drone":
        this.drone(now, options);
        break;
      case "blip":
        this.blip(now, options);
        break;
      case "heartbeat":
        this.heartbeat(now);
        break;
      case "tone":
      default:
        this.tone(now, options.freq ?? 440, options.gain ?? 0.05, 0.8);
        break;
    }
  }

  /**
   * Cut everything that is still ringing. Scheduled envelopes cannot be
   * cancelled individually, so swapping the master bus is the cheap way to
   * guarantee silence on reset ("重新拍一条" must not inherit the last take).
   */
  reset(): void {
    if (!this.ctx || !this.master) return;
    try {
      this.master.disconnect();
    } catch {
      // already disconnected
    }
    const master = this.ctx.createGain();
    master.gain.value = 0.6;
    master.connect(this.ctx.destination);
    this.master = master;
  }

  private drone(now: number, options: PlayOptions): void {
    const ctx = this.ctx!;
    const master = this.master!;
    const gain = options.gain ?? 0.035;
    const base = options.freq ?? 55;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 240;
    filter.Q.value = 0.8;
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(gain, now + 1.2);
    envelope.gain.setValueAtTime(gain, now + 3.4);
    envelope.gain.linearRampToValueAtTime(0, now + 5.2);
    filter.connect(envelope);
    envelope.connect(master);
    [base, base * 1.013].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? "sawtooth" : "sine";
      osc.frequency.value = freq;
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + 5.4);
    });
  }

  private blip(now: number, options: PlayOptions): void {
    const ctx = this.ctx!;
    const master = this.master!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = options.freq ?? 1180;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(options.gain ?? 0.025, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  private heartbeat(now: number): void {
    this.thump(now);
    this.thump(now + 0.34);
  }

  private thump(now: number): void {
    const ctx = this.ctx!;
    const master = this.master!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(72, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.22);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + 0.34);
  }

  private tone(now: number, freq: number, gainValue: number, duration: number): void {
    const ctx = this.ctx!;
    const master = this.master!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(gainValue, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }
}

export const audio = new AudioEngine();
