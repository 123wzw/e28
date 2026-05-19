import type { Trace, Span } from '../../shared/types';

interface ColdStartMetrics {
  serviceName: string;
  totalInvocations: number;
  coldStartCount: number;
  coldStartRate: number;
  avgColdStartDuration: number;
  minColdStartDuration: number;
  maxColdStartDuration: number;
  lastColdStart: number;
}

const serviceMetrics = new Map<string, ColdStartMetrics>();

export function analyzeColdStart(trace: Trace): void {
  const coldStartSpans = trace.spans.filter(span => span.isColdStart);
  
  if (coldStartSpans.length === 0) {
    updateServiceMetrics(trace.rootService, false, 0);
    return;
  }
  
  const totalColdStartDuration = coldStartSpans.reduce(
    (sum, span) => sum + span.duration, 
    0
  );
  
  updateServiceMetrics(trace.rootService, true, totalColdStartDuration);
  detectAnomalies(trace, coldStartSpans);
}

function updateServiceMetrics(
  serviceName: string, 
  hasColdStart: boolean, 
  coldStartDuration: number
): void {
  let metrics = serviceMetrics.get(serviceName);
  
  if (!metrics) {
    metrics = {
      serviceName,
      totalInvocations: 0,
      coldStartCount: 0,
      coldStartRate: 0,
      avgColdStartDuration: 0,
      minColdStartDuration: Infinity,
      maxColdStartDuration: 0,
      lastColdStart: 0
    };
  }
  
  metrics.totalInvocations++;
  
  if (hasColdStart) {
    metrics.coldStartCount++;
    metrics.avgColdStartDuration = 
      (metrics.avgColdStartDuration * (metrics.coldStartCount - 1) + coldStartDuration) / 
      metrics.coldStartCount;
    metrics.minColdStartDuration = Math.min(metrics.minColdStartDuration, coldStartDuration);
    metrics.maxColdStartDuration = Math.max(metrics.maxColdStartDuration, coldStartDuration);
    metrics.lastColdStart = Date.now();
  }
  
  metrics.coldStartRate = metrics.coldStartCount / metrics.totalInvocations;
  
  serviceMetrics.set(serviceName, metrics);
}

function detectAnomalies(trace: Trace, coldStartSpans: Span[]): void {
  const thresholds = {
    warningDuration: 500,
    criticalDuration: 1000
  };
  
  for (const span of coldStartSpans) {
    if (span.duration > thresholds.criticalDuration) {
      console.warn(
        `[CRITICAL] Cold start anomaly detected for ${trace.rootService}: ` +
        `${span.duration.toFixed(2)}ms exceeds critical threshold`
      );
    } else if (span.duration > thresholds.warningDuration) {
      console.info(
        `[WARNING] Cold start warning for ${trace.rootService}: ` +
        `${span.duration.toFixed(2)}ms exceeds warning threshold`
      );
    }
  }
}

export function getServiceMetrics(serviceName?: string): ColdStartMetrics | ColdStartMetrics[] | undefined {
  if (serviceName) {
    return serviceMetrics.get(serviceName);
  }
  return Array.from(serviceMetrics.values());
}

export function getHighColdStartServices(threshold: number = 0.3): ColdStartMetrics[] {
  return Array.from(serviceMetrics.values())
    .filter(metrics => metrics.coldStartRate > threshold)
    .sort((a, b) => b.coldStartRate - a.coldStartRate);
}

export function getSlowestColdStarts(limit: number = 10): ColdStartMetrics[] {
  return Array.from(serviceMetrics.values())
    .filter(metrics => metrics.coldStartCount > 0)
    .sort((a, b) => b.avgColdStartDuration - a.avgColdStartDuration)
    .slice(0, limit);
}
