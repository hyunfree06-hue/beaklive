/**
 * Client-side rate limiter / batcher for high-frequency heart taps.
 */

export type HeartBatcherOptions = {
  /** Max hearts accepted per window from this client. */
  maxPerWindow?: number;
  /** Window length in ms. */
  windowMs?: number;
  /** Flush interval for coalescing taps into one broadcast. */
  flushMs?: number;
  onFlush: (count: number) => void | Promise<void>;
};

export class HeartBatcher {
  private pending = 0;
  private windowCount = 0;
  private windowStartedAt = 0;
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly maxPerWindow: number;
  private readonly windowMs: number;
  private readonly flushMs: number;
  private readonly onFlush: HeartBatcherOptions["onFlush"];

  constructor(options: HeartBatcherOptions) {
    this.maxPerWindow = options.maxPerWindow ?? 30;
    this.windowMs = options.windowMs ?? 1000;
    this.flushMs = options.flushMs ?? 120;
    this.onFlush = options.onFlush;
  }

  /** Returns false when rate-limited. */
  tap(count = 1): boolean {
    const now = Date.now();
    if (now - this.windowStartedAt > this.windowMs) {
      this.windowStartedAt = now;
      this.windowCount = 0;
    }

    if (this.windowCount >= this.maxPerWindow) {
      return false;
    }

    const accepted = Math.min(count, this.maxPerWindow - this.windowCount);
    this.windowCount += accepted;
    this.pending += accepted;

    if (!this.flushTimer) {
      this.flushTimer = setTimeout(() => {
        void this.flush();
      }, this.flushMs);
    }

    return true;
  }

  async flush(): Promise<void> {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }

    const count = this.pending;
    this.pending = 0;
    if (count <= 0) return;
    await this.onFlush(count);
  }

  dispose(): void {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    this.pending = 0;
  }
}

const DEFAULT_BANNED_WORDS = [
  "씨발",
  "시발",
  "병신",
  "좆",
  "새끼",
  "fuck",
  "shit",
  "bitch",
];

export function containsBannedWord(
  content: string,
  extraWords: string[] = [],
): boolean {
  const normalized = content.toLowerCase().replace(/\s+/g, "");
  const words = [...DEFAULT_BANNED_WORDS, ...extraWords];
  return words.some((word) => normalized.includes(word.toLowerCase()));
}

export class MessageRateLimiter {
  private timestamps: number[] = [];

  constructor(
    private readonly maxMessages: number = 5,
    private readonly windowMs: number = 3000,
  ) {}

  tryAcquire(): boolean {
    const now = Date.now();
    this.timestamps = this.timestamps.filter(
      (ts) => now - ts < this.windowMs,
    );
    if (this.timestamps.length >= this.maxMessages) {
      return false;
    }
    this.timestamps.push(now);
    return true;
  }
}
