import type { Trace, FunctionStats, DashboardStats } from '../shared/types';

function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

const functionNames = [
  'api-gateway-handler',
  'user-authentication',
  'data-processor',
  'image-resizer',
  'notification-sender',
  'payment-processor',
  'order-fulfillment',
  'analytics-collector'
];

export const mockTraces: Trace[] = [];

const now = Date.now();
for (let i = 0; i < 20; i++) {
  const traceId = generateId();
  const startTime = now - i * 60000 - Math.random() * 30000;
  const hasColdStart = Math.random() > 0.5;
  const coldStartDuration = hasColdStart ? 200 + Math.random() * 500 : 0;
  
  const spans = [];
  const serviceName = functionNames[i % functionNames.length];
  
  const rootSpan = {
    id: generateId(),
    traceId,
    name: `${serviceName}-invocation`,
    serviceName,
    startTime,
    endTime: startTime + 100 + Math.random() * 500,
    duration: 0,
    isColdStart: false,
    attributes: {
      'faas.trigger': 'http',
      'cloud.provider': 'aws',
      'faas.name': serviceName
    }
  };
  rootSpan.duration = rootSpan.endTime - rootSpan.startTime;
  spans.push(rootSpan);
  
  if (hasColdStart) {
    const coldStartSpan = {
      id: generateId(),
      traceId,
      parentId: rootSpan.id,
      name: 'cold-start-initialization',
      serviceName,
      startTime: startTime - coldStartDuration,
      endTime: startTime,
      duration: coldStartDuration,
      isColdStart: true,
      coldStartDuration,
      attributes: {
        'cold.start': 'true',
        'init.phase': 'runtime-bootstrap'
      }
    };
    spans.push(coldStartSpan);
  }
  
  const childSpansCount = Math.floor(Math.random() * 4) + 1;
  let childStartTime = startTime + 50;
  for (let j = 0; j < childSpansCount; j++) {
    const childDuration = 30 + Math.random() * 100;
    const childSpan = {
      id: generateId(),
      traceId,
      parentId: rootSpan.id,
      name: `operation-${j + 1}`,
      serviceName,
      startTime: childStartTime,
      endTime: childStartTime + childDuration,
      duration: childDuration,
      isColdStart: false,
      attributes: {
        'db.type': 'dynamodb',
        'operation': `query-${j}`
      }
    };
    spans.push(childSpan);
    childStartTime += childDuration + 10;
  }
  
  spans.sort((a, b) => a.startTime - b.startTime);
  const traceStartTime = Math.min(...spans.map(s => s.startTime));
  const traceEndTime = Math.max(...spans.map(s => s.endTime));
  
  mockTraces.push({
    id: traceId,
    startTime: traceStartTime,
    endTime: traceEndTime,
    duration: traceEndTime - traceStartTime,
    spans,
    rootService: serviceName,
    hasColdStart,
    totalColdStartDuration: coldStartDuration
  });
}

export const mockFunctions: FunctionStats[] = functionNames.map(name => {
  const totalInvocations = 50 + Math.floor(Math.random() * 200);
  const coldStartCount = Math.floor(totalInvocations * (0.1 + Math.random() * 0.3));
  return {
    name,
    totalInvocations,
    coldStartCount,
    coldStartRate: coldStartCount / totalInvocations,
    avgDuration: 150 + Math.random() * 300,
    avgColdStartDuration: 200 + Math.random() * 400,
    lastInvocation: now - Math.random() * 300000
  };
});

export function getDashboardStats(): DashboardStats {
  const totalInvocations = mockFunctions.reduce((sum, f) => sum + f.totalInvocations, 0);
  const totalColdStarts = mockFunctions.reduce((sum, f) => sum + f.coldStartCount, 0);
  const avgDuration = mockFunctions.reduce((sum, f) => sum + f.avgDuration, 0) / mockFunctions.length;
  
  const coldStartTrend = [];
  for (let i = 23; i >= 0; i--) {
    const hour = new Date(now - i * 3600000).getHours();
    coldStartTrend.push({
      time: `${hour}:00`,
      count: Math.floor(Math.random() * 20) + 5
    });
  }
  
  return {
    totalInvocations,
    totalTraces: mockTraces.length,
    coldStartRate: totalColdStarts / totalInvocations,
    avgDuration,
    functions: mockFunctions.length,
    recentTraces: mockTraces.slice(0, 10),
    coldStartTrend
  };
}

export function getTraceById(id: string): Trace | undefined {
  return mockTraces.find(t => t.id === id);
}

export function getFunctionByName(name: string): (FunctionStats & { traces: Trace[] }) | undefined {
  const func = mockFunctions.find(f => f.name === name);
  if (!func) return undefined;
  
  const traces = mockTraces.filter(t => t.rootService === name);
  return { ...func, traces };
}
