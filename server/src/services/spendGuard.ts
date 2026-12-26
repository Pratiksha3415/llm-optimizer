/**
 * Hard daily spend cap for the server-side LLM intake key.
 * Resets automatically at UTC midnight.
 */
export class DailySpendGuard {
  private currentDay: string;
  private spentUsd = 0;
  private readonly capUsd: number;

  constructor(capUsd: number) {
    this.capUsd = capUsd;
    this.currentDay = new Date().toISOString().slice(0, 10);
  }

  private rolloverIfNeeded(): void {
    const today = new Date().toISOString().slice(0, 10);
    if (today !== this.currentDay) {
      this.currentDay = today;
      this.spentUsd = 0;
    }
  }

  canSpend(estimatedCostUsd: number): boolean {
    this.rolloverIfNeeded();
    return this.spentUsd + estimatedCostUsd <= this.capUsd;
  }

  recordSpend(actualCostUsd: number): void {
    this.rolloverIfNeeded();
    this.spentUsd += Math.max(0, actualCostUsd);
  }

  getStatus(): { day: string; spentUsd: number; capUsd: number; remainingUsd: number } {
    this.rolloverIfNeeded();
    return {
      day: this.currentDay,
      spentUsd: Math.round(this.spentUsd * 10000) / 10000,
      capUsd: this.capUsd,
      remainingUsd: Math.max(0, Math.round((this.capUsd - this.spentUsd) * 10000) / 10000),
    };
  }
}
