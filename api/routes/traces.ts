import { Router } from 'express';
import { mockTraces, getTraceById } from '../mockData';
import type { Trace } from '../../shared/types';

const router = Router();

let receivedSampledTraces: Trace[] = [];

export function setSampledTraces(traces: Trace[]) {
  receivedSampledTraces = traces;
}

router.get('/', (req, res) => {
  const source = req.query.source as string;
  const limit = parseInt(req.query.limit as string) || 50;
  
  let traces: Trace[] = [];
  
  if (source === 'sampled') {
    traces = receivedSampledTraces;
  } else if (source === 'mock') {
    traces = mockTraces;
  } else {
    traces = [...receivedSampledTraces, ...mockTraces].slice(0, limit);
  }
  
  res.json({ 
    data: traces.slice(0, limit),
    source,
    total: traces.length
  });
});

router.get('/:id', (req, res) => {
  const traceId = req.params.id;
  
  let trace = receivedSampledTraces.find(t => t.id === traceId);
  
  if (!trace) {
    trace = getTraceById(traceId);
  }
  
  if (!trace) {
    return res.status(404).json({ error: 'Trace not found' });
  }
  res.json({ data: trace });
});

export default router;
