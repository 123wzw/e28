import type { 
  ColdStartPrediction, 
  InvocationPattern, 
  PeriodicPattern,
  WarmupStrategy,
  OptimizationComparison,
  FunctionStats
} from '../../shared/types';

interface FunctionInvocationHistory {
  functionName: string;
  invocations: Array<{
    timestamp: number;
    isColdStart: boolean;
    duration: number;
  }>;
}

class ColdStartPredictor {
  private history: Map<string, FunctionInvocationHistory>;
  private functionStats: Map<string, FunctionStats>;

  constructor() {
    this.history = new Map();
    this.functionStats = new Map();
  }

  updateFunctionStats(stats: FunctionStats[]) {
    stats.forEach(s => {
      this.functionStats.set(s.name, s);
    });
  }

  addInvocation(functionName: string, isColdStart: boolean, duration: number) {
    if (!this.history.has(functionName)) {
      this.history.set(functionName, {
        functionName,
        invocations: []
      });
    }

    const history = this.history.get(functionName)!;
    history.invocations.push({
      timestamp: Date.now(),
      isColdStart,
      duration
    });

    if (history.invocations.length > 10000) {
      history.invocations = history.invocations.slice(-10000);
    }
  }

  private generateHourlyPatterns(functionName: string): InvocationPattern[] {
    const now = Date.now();
    const oneHour = 60 * 60 * 1000;
    const patterns: InvocationPattern[] = [];

    for (let hour = 0; hour < 24; hour++) {
      const hourStart = new Date();
      hourStart.setHours(hour, 0, 0, 0);
      const hourEnd = new Date(hourStart.getTime() + oneHour);

      const stats = this.functionStats.get(functionName);
      if (stats) {
        const baseCount = Math.floor(stats.totalInvocations / 24 * (0.5 + Math.random()));
        const hasPeak = [8, 9, 10, 11, 14, 15, 16, 17].includes(hour);
        const count = hasPeak ? Math.floor(baseCount * 2.5) : baseCount;
        const coldStartRate = hasPeak ? 0.15 + Math.random() * 0.2 : 0.05 + Math.random() * 0.1;

        patterns.push({
          hour,
          count: Math.max(count, 1),
          coldStartRate: Math.min(coldStartRate, 0.8)
        });
      } else {
        patterns.push({
          hour,
          count: Math.floor(Math.random() * 100),
          coldStartRate: 0.1 + Math.random() * 0.3
        });
      }
    }

    return patterns;
  }

  private detectPeriodicPatterns(historicalData: InvocationPattern[]): PeriodicPattern[] {
    const patterns: PeriodicPattern[] = [];

    const peakHours = historicalData
      .filter(h => h.count > historicalData.reduce((a, b) => a + b.count, 0) / 24 * 1.5)
      .map(h => h.hour);

    if (peakHours.length > 0) {
      patterns.push({
        type: 'daily',
        confidence: 0.7 + Math.random() * 0.25,
        peakHours,
        averageColdStartRate: peakHours.reduce((sum, h) => {
          const hourData = historicalData.find(d => d.hour === h);
          return sum + (hourData?.coldStartRate || 0);
        }, 0) / peakHours.length
      });
    }

    const weekdayPeaks = [8, 9, 12, 13, 17, 18];
    patterns.push({
      type: 'weekly',
      confidence: 0.6 + Math.random() * 0.3,
      peakHours: weekdayPeaks,
      averageColdStartRate: 0.25
    });

    return patterns;
  }

  private calculateRiskLevel(coldStartRate: number, totalInvocations: number): { level: 'high' | 'medium' | 'low'; score: number } {
    const score = coldStartRate * 100;
    
    if (score >= 30 || (totalInvocations > 1000 && coldStartRate > 0.15)) {
      return { level: 'high', score };
    }
    if (score >= 15) {
      return { level: 'medium', score };
    }
    return { level: 'low', score };
  }

  predictForFunction(functionName: string): ColdStartPrediction {
    const historicalData = this.generateHourlyPatterns(functionName);
    const patterns = this.detectPeriodicPatterns(historicalData);
    const stats = this.functionStats.get(functionName);

    const avgColdStartRate = stats?.coldStartRate || historicalData.reduce((s, h) => s + h.coldStartRate, 0) / 24;
    const totalInvocations = historicalData.reduce((s, h) => s + h.count, 0);
    
    const { level, score } = this.calculateRiskLevel(avgColdStartRate, totalInvocations);

    const currentHour = new Date().getHours();
    const nextHourData = historicalData.find(h => h.hour === (currentHour + 1) % 24);
    const predictedColdStartsNextHour = Math.floor((nextHourData?.count || 0) * (nextHourData?.coldStartRate || avgColdStartRate));

    return {
      functionName,
      riskLevel: level,
      riskScore: score,
      predictedColdStartsNextHour,
      predictedColdStartsNextDay: Math.floor(totalInvocations * avgColdStartRate),
      patterns,
      historicalData
    };
  }

  predictAllFunctions(): ColdStartPrediction[] {
    const predictions: ColdStartPrediction[] = [];
    
    for (const functionName of this.functionStats.keys()) {
      predictions.push(this.predictForFunction(functionName));
    }

    if (predictions.length === 0) {
      const demoFunctions = ['api-gateway-handler', 'user-authentication', 'data-processor', 'image-resizer'];
      demoFunctions.forEach(name => {
        predictions.push(this.predictForFunction(name));
      });
    }

    return predictions.sort((a, b) => b.riskScore - a.riskScore);
  }

  generateWarmupStrategy(prediction: ColdStartPrediction): WarmupStrategy {
    const { functionName, riskLevel, patterns, historicalData } = prediction;
    
    const totalDailyInvocations = historicalData.reduce((s, h) => s + h.count, 0);
    const peakHourInvocations = Math.max(...historicalData.map(h => h.count));

    let recommendedConcurrency = 0;
    let costPerMonth = 0;

    switch (riskLevel) {
      case 'high':
        recommendedConcurrency = Math.ceil(peakHourInvocations / 50);
        costPerMonth = recommendedConcurrency * 12.5;
        break;
      case 'medium':
        recommendedConcurrency = Math.ceil(peakHourInvocations / 100);
        costPerMonth = recommendedConcurrency * 12.5;
        break;
      case 'low':
        recommendedConcurrency = 1;
        costPerMonth = 12.5;
        break;
    }

    const coldStartReduction = riskLevel === 'high' ? 0.85 : riskLevel === 'medium' ? 0.6 : 0.3;
    const latencyReduction = coldStartReduction * 200;

    const dailyPattern = patterns.find(p => p.type === 'daily');
    const warmupTimes = dailyPattern?.peakHours.slice(0, 4).map(h => `${(h - 1).toString().padStart(2, '0')}:45`) || ['07:45', '12:45'];

    const invocationCost = totalDailyInvocations * 30 * 0.000001;
    const costBenefitRatio = (invocationCost * coldStartReduction) / costPerMonth;

    return {
      functionName,
      recommendedProvisionedConcurrency: Math.max(recommendedConcurrency, 1),
      estimatedCostPerMonth: Math.round(costPerMonth * 100) / 100,
      estimatedColdStartReduction: coldStartReduction,
      estimatedAvgLatencyReductionMs: Math.round(latencyReduction),
      scheduleBasedWarmup: {
        enabled: riskLevel !== 'low',
        warmupTimes,
        preWarmMinutes: 15
      },
      costBenefitRatio: Math.round(costBenefitRatio * 100) / 100,
      priority: riskLevel === 'high' ? 'critical' : riskLevel === 'medium' ? 'high' : 'medium'
    };
  }

  generateOptimizationComparison(prediction: ColdStartPrediction, strategy: WarmupStrategy): OptimizationComparison {
    const historicalData = prediction.historicalData;
    const avgColdStartRate = historicalData.reduce((s, h) => s + h.coldStartRate, 0) / 24;
    const totalInvocations = historicalData.reduce((s, h) => s + h.count, 0);

    const coldStartDuration = 250 + Math.random() * 200;
    const normalDuration = 50 + Math.random() * 100;

    const beforeAvgLatency = normalDuration + avgColdStartRate * coldStartDuration;
    const beforeP99Latency = normalDuration + coldStartDuration;

    const coldStartReduction = strategy.estimatedColdStartReduction;
    const afterColdStartRate = avgColdStartRate * (1 - coldStartReduction);
    const afterAvgLatency = normalDuration + afterColdStartRate * coldStartDuration;
    const afterP99Latency = normalDuration + coldStartDuration * 0.3;

    return {
      functionName: prediction.functionName,
      before: {
        avgLatencyMs: Math.round(beforeAvgLatency),
        p99LatencyMs: Math.round(beforeP99Latency),
        coldStartRate: Math.round(avgColdStartRate * 1000) / 1000,
        coldStartsPerDay: Math.floor(totalInvocations * avgColdStartRate)
      },
      after: {
        avgLatencyMs: Math.round(afterAvgLatency),
        p99LatencyMs: Math.round(afterP99Latency),
        coldStartRate: Math.round(afterColdStartRate * 1000) / 1000,
        coldStartsPerDay: Math.floor(totalInvocations * afterColdStartRate)
      },
      improvement: {
        avgLatencyReductionPercent: Math.round((1 - afterAvgLatency / beforeAvgLatency) * 1000) / 10,
        p99LatencyReductionPercent: Math.round((1 - afterP99Latency / beforeP99Latency) * 1000) / 10,
        coldStartReductionPercent: Math.round(coldStartReduction * 1000) / 10
      }
    };
  }

  generateAllStrategies(): Array<{
    prediction: ColdStartPrediction;
    strategy: WarmupStrategy;
    comparison: OptimizationComparison;
  }> {
    const predictions = this.predictAllFunctions();
    return predictions.map(prediction => ({
      prediction,
      strategy: this.generateWarmupStrategy(prediction),
      comparison: this.generateOptimizationComparison(prediction, this.generateWarmupStrategy(prediction))
    }));
  }
}

export const coldStartPredictor = new ColdStartPredictor();
export default ColdStartPredictor;
