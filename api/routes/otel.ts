import { Router } from 'express';
import type { Span, Trace } from '../../shared/types';
import { analyzeColdStart } from '../services/coldStartAnalyzer';
import { traceSampler } from '../services/traceSampler';
import { setSampledTraces } from './traces.js';

const router = Router();

export const receivedTraces: Trace[] = [];
export const sampledTraces: Trace[] = [];
const MAX_STORED_TRACES = 1000;

router.post('/traces', (req, res) => {
  try {
    const otelData = req.body;
    
    if (!otelData.resourceSpans || !Array.isArray(otelData.resourceSpans)) {
      return res.status(400).json({ status: 'error', message: 'Invalid OTLP format' });
    }
    
    const traces: Trace[] = [];
    
    for (const resourceSpan of otelData.resourceSpans) {
      const serviceName = resourceSpan.resource?.attributes?.find(
        (attr: any) => attr.key === 'service.name'
      )?.value?.stringValue || 'unknown-service';
      
      if (!resourceSpan.scopeSpans) continue;
      
      for (const scopeSpan of resourceSpan.scopeSpans) {
        if (!scopeSpan.spans) continue;
        
        const spansByTrace = new Map<string, Span[]>();
        
        for (const span of scopeSpan.spans) {
          const traceId = span.traceId;
          const spanId = span.spanId;
          const parentSpanId = span.parentSpanId;
          const name = span.name;
          const startTimeUnixNano = parseInt(span.startTimeUnixNano);
          const endTimeUnixNano = parseInt(span.endTimeUnixNano);
          const startTime = startTimeUnixNano / 1e6;
          const endTime = endTimeUnixNano / 1e6;
          const duration = endTime - startTime;
          
          const attributes: Record<string, string> = {};
          if (span.attributes) {
            for (const attr of span.attributes) {
              const value = attr.value.stringValue || 
                           attr.value.intValue || 
                           attr.value.boolValue ||
                           attr.value.doubleValue;
              if (value !== undefined) {
                attributes[attr.key] = String(value);
              }
            }
          }
          
          const isColdStart = attributes['cold.start'] === 'true' ||
                             name.includes('cold-start') ||
                             name.includes('init') ||
                             name.includes('initialize');
          
          const coldStartDuration = isColdStart ? duration : undefined;
          
          const processedSpan: Span = {
            id: spanId,
            traceId,
            parentId: parentSpanId,
            name,
            serviceName,
            startTime,
            endTime,
            duration,
            isColdStart,
            coldStartDuration,
            attributes
          };
          
          if (!spansByTrace.has(traceId)) {
            spansByTrace.set(traceId, []);
          }
          spansByTrace.get(traceId)!.push(processedSpan);
        }
        
        for (const [traceId, spans] of spansByTrace) {
          spans.sort((a, b) => a.startTime - b.startTime);
          const traceStartTime = Math.min(...spans.map(s => s.startTime));
          const traceEndTime = Math.max(...spans.map(s => s.endTime));
          const hasColdStart = spans.some(s => s.isColdStart);
          const totalColdStartDuration = spans
            .filter(s => s.isColdStart)
            .reduce((sum, s) => sum + s.duration, 0);
          
          const trace: Trace = {
            id: traceId,
            startTime: traceStartTime,
            endTime: traceEndTime,
            duration: traceEndTime - traceStartTime,
            spans,
            rootService: serviceName,
            hasColdStart,
            totalColdStartDuration
          };

          const { shouldSample, reason } = traceSampler.shouldSample(trace);
          
          if (shouldSample) {
            analyzeColdStart(trace);
            traces.push(trace);
            
            sampledTraces.unshift(trace);
            if (sampledTraces.length > MAX_STORED_TRACES) {
              sampledTraces.pop();
            }
          }
          
          receivedTraces.unshift(trace);
          if (receivedTraces.length > MAX_STORED_TRACES) {
            receivedTraces.pop();
          }
        }
      }
    }
    
    const samplingStats = traceSampler.getStats();
    res.json({ 
      status: 'ok', 
      tracesReceived: receivedTraces.length,
      tracesSampled: traces.length,
      sampleRate: samplingStats.sampleRate,
      samplingStats
    });
  } catch (error) {
    console.error('Error processing OTLP traces:', error);
    res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
});

router.get('/received', (req, res) => {
  res.json({ data: receivedTraces });
});

router.get('/sampled', (req, res) => {
  res.json({ data: sampledTraces });
});

router.get('/sampling/stats', (req, res) => {
  const stats = traceSampler.getStats();
  res.json({ data: stats });
});

router.get('/sampling/config', (req, res) => {
  const config = traceSampler.getConfig();
  res.json({ data: config });
});

router.put('/sampling/config', (req, res) => {
  try {
    traceSampler.updateConfig(req.body);
    const config = traceSampler.getConfig();
    res.json({ status: 'ok', data: config });
  } catch (error) {
    res.status(400).json({ status: 'error', message: 'Invalid configuration' });
  }
});

router.post('/sampling/reset', (req, res) => {
  traceSampler.resetStats();
  res.json({ status: 'ok', message: 'Sampling statistics reset' });
});

export default router;
