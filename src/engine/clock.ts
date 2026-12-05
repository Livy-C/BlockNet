type Timer = { id: number; at: number; fn: () => void };

/**
 * Deterministic clock. All narrative timers run on this clock, never on
 * setTimeout, so the director can pause, step and replay a scene identically.
 */
class Clock {
  private t = 0;
  private paused = false;
  private timers: Timer[] = [];
  private seq = 1;

  now(): number {
    return this.t;
  }

  isPaused(): boolean {
    return this.paused;
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
  }

  after(ms: number, fn: () => void): number {
    const id = this.seq++;
    this.timers.push({ id, at: this.t + Math.max(0, ms), fn });
    return id;
  }

  cancel(id: number): void {
    this.timers = this.timers.filter((timer) => timer.id !== id);
  }

  tick(deltaMs: number): void {
    if (this.paused) return;
    this.t += Math.max(0, Math.min(deltaMs, 250));
    this.flush();
  }

  /** Run every timer scheduled within the next ms, advancing virtual time. */
  advance(ms: number): void {
    const target = this.t + ms;
    for (;;) {
      const next = this.timers
        .filter((timer) => timer.at <= target)
        .sort((a, b) => a.at - b.at)[0];
      if (!next) break;
      this.timers = this.timers.filter((timer) => timer.id !== next.id);
      this.t = Math.max(this.t, next.at);
      next.fn();
    }
    this.t = target;
  }

  reset(): void {
    this.t = 0;
    this.timers = [];
    this.paused = false;
  }

  private flush(): void {
    const due = this.timers.filter((timer) => timer.at <= this.t);
    if (!due.length) return;
    this.timers = this.timers.filter((timer) => timer.at > this.t);
    due.sort((a, b) => a.at - b.at).forEach((timer) => timer.fn());
  }
}

export const clock = new Clock();
