import type { Trace, Span } from '../../shared/types';

export interface SamplingConfig {
  enabled: boolean;
  defaultSampleRate: number;
  coldStartSampleRate: number;
  errorSampleRate: number;
  slowTraceThresholdMs: number;
  slowTraceSampleRate: number;
  maxTracesPerMinute: number;
}

export interface SamplingStats {
  totalReceived: number;
  totalSampled: number;
  totalDropped: number;
  coldStartTraces: number;
  errorTraces: number;
  slowTraces: number;
  sampleRate: number;
}

const DEFAULT_CONFIG: SamplingConfig = {
  enabled: true,
  defaultSampleRate: 0.1,
  coldStartSampleRate: 1.0,
  errorSampleRate: 1.0,
  slowTraceThresholdMs: 3000,
  slowTraceSampleRate: 1.0,
  maxTracesPerMinute: 1000
};

class TraceSampler {
  private config: SamplingConfig;
  private stats: SamplingStats;
  private tracesThisMinute: number;
  private minuteStartTime: number;
  private recentTraceIds: Set<string>;

  constructor() {
    this.config = { ...DEFAULT_CONFIG };
    this.stats = this.initStats();
    this.tracesThisMinute = 0;
    this.minuteStartTime = Date.now();
    this.recentTraceIds = new Set();
  }

  private initStats(): SamplingStats {
    return {
      totalReceived: 0,
      totalSampled: 0,
      totalDropped: 0,
      coldStartTraces: 0,
      errorTraces: 0,
      slowTraces: 0,
      sampleRate: 0
    };
  }

  private checkRateLimit(): boolean {
    const now = Date.now();
    const oneMinuteMs = 60 * 1000;

    if (now - this.minuteStartTime > oneMinuteMs) {
      this.tracesThisMinute = 0;
      this.minuteStartTime = now;
    }

    return this.tracesThisMinute < this.config.maxTracesPerMinute;
  }

  private hasColdStart(trace: Trace): boolean {
    return trace.hasColdStart || trace.spans.some(span => span.isColdStart);
  }

  private hasError(trace: Trace): boolean {
    return trace.spans.some(span => 
      span.attributes['error'] === 'true' ||
      span.attributes['otel.status_code'] === 'ERROR' ||
      span.name.includes('error') ||
      span.name.includes('exception')
    );
  }

  private isSlowTrace(trace: Trace): boolean {
    return trace.duration > this.config.slowTraceThresholdMs;
  }

  private shouldSampleByProbability(sampleRate: number): boolean {
    return Math.random() < sampleRate;
  }

  private determineTracePriority(trace: Trace): { priority: 'critical' | 'high' | 'normal'; sampleRate: number } {
    const hasColdStart = this.hasColdStart(trace);
    const hasError = this.hasError(trace);
    const isSlow = this.isSlowTrace(trace);

    if (hasError) {
      return { priority: 'critical', sampleRate: this.config.errorSampleRate };
    }

    if (hasColdStart) {
      return { priority: 'high', sampleRate: this.config.coldStartSampleRate };
    }

    if (isSlow) {
      return { priority: 'high', sampleRate: this.config.slowTraceSampleRate };
    }

    return { priority: 'normal', sampleRate: this.config.defaultSampleRate };
  }

  shouldSample(trace: Trace): { shouldSample: boolean; reason: string } {
    this.stats.totalReceived++;

    if (!this.config.enabled) {
      this.stats.totalSampled++;
      return { shouldSample: true, reason: 'sampling_disabled' };
    }

    if (this.recentTraceIds.has(trace.id)) {
      this.stats.totalDropped++;
      return { shouldSample: false, reason: 'duplicate_trace' };
    }

    if (!this.checkRateLimit()) {
      this.stats.totalDropped++;
      return { shouldSample: false, reason: 'rate_limit_exceeded' };
    }

    const { priority, sampleRate } = this.determineTracePriority(trace);

    if (priority === 'critical') {
      this.stats.errorTraces++;
    }
    if (priority === 'high' && this.hasColdStart(trace)) {
      this.stats.coldStartTraces++;
    }
    if (this.isSlowTrace(trace)) {
      this.stats.slowTraces++;
    }

    const shouldSample = this.shouldSampleByProbability(sampleRate);

    if (shouldSample) {
      this.stats.totalSampled++;
      this.tracesThisMinute++;
      this.recentTraceIds.add(trace.id);

      setTimeout(() => {
        this.recentTraceIds.delete(trace.id);
      }, 5 * 60 * 1000);
    } else {
      this.stats.totalDropped++;
    }

    this.stats.sampleRate = this.stats.totalReceived > 0
      ? this.stats.totalSampled / this.stats.totalReceived
      : 0;

    return {
      shouldSample,
      reason: `${priority}_priority_${shouldSample ? 'sampled' : 'dropped'}`
    };
  }

  updateConfig(newConfig: Partial<SamplingConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  getConfig(): SamplingConfig {
    return { ...this.config };
  }

  getStats(): SamplingStats {
    return { ...this.stats };
  }

  resetStats(): void {
    this.stats = this.initStats();
    this.tracesThisMinute = 0;
    this.minuteStartTime = Date.now();
  }
}

export const traceSampler = new TraceSampler();
export default TraceSampler;
