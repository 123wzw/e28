export interface Span {
  id: string;
  traceId: string;
  parentId?: string;
  name: string;
  serviceName: string;
  startTime: number;
  endTime: number;
  duration: number;
  isColdStart: boolean;
  coldStartDuration?: number;
  attributes: Record<string, string>;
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

export interface SamplingConfig {
  enabled: boolean;
  defaultSampleRate: number;
  coldStartSampleRate: number;
  errorSampleRate: number;
  slowTraceThresholdMs: number;
  slowTraceSampleRate: number;
  maxTracesPerMinute: number;
}

export interface InvocationPattern {
  hour: number;
  count: number;
  coldStartRate: number;
}

export interface PeriodicPattern {
  type: 'hourly' | 'daily' | 'weekly';
  confidence: number;
  peakHours: number[];
  averageColdStartRate: number;
}

export interface ColdStartPrediction {
  functionName: string;
  riskLevel: 'high' | 'medium' | 'low';
  riskScore: number;
  predictedColdStartsNextHour: number;
  predictedColdStartsNextDay: number;
  patterns: PeriodicPattern[];
  historicalData: InvocationPattern[];
}

export interface WarmupStrategy {
  functionName: string;
  recommendedProvisionedConcurrency: number;
  estimatedCostPerMonth: number;
  estimatedColdStartReduction: number;
  estimatedAvgLatencyReductionMs: number;
  scheduleBasedWarmup: {
    enabled: boolean;
    warmupTimes: string[];
    preWarmMinutes: number;
  };
  costBenefitRatio: number;
  priority: 'critical' | 'high' | 'medium' | 'low';
}

export interface OptimizationComparison {
  functionName: string;
  before: {
    avgLatencyMs: number;
    p99LatencyMs: number;
    coldStartRate: number;
    coldStartsPerDay: number;
  };
  after: {
    avgLatencyMs: number;
    p99LatencyMs: number;
    coldStartRate: number;
    coldStartsPerDay: number;
  };
  improvement: {
    avgLatencyReductionPercent: number;
    p99LatencyReductionPercent: number;
    coldStartReductionPercent: number;
  };
}

export interface Trace {
  id: string;
  startTime: number;
  endTime: number;
  duration: number;
  spans: Span[];
  rootService: string;
  hasColdStart: boolean;
  totalColdStartDuration: number;
}

export interface FunctionStats {
  name: string;
  totalInvocations: number;
  coldStartCount: number;
  coldStartRate: number;
  avgDuration: number;
  avgColdStartDuration: number;
  lastInvocation: number;
}

export interface DashboardStats {
  totalInvocations: number;
  totalTraces: number;
  coldStartRate: number;
  avgDuration: number;
  functions: number;
  recentTraces: Trace[];
  coldStartTrend: { time: string; count: number }[];
}

export interface ApiResponse<T> {
  data: T;
  error?: string;
}
