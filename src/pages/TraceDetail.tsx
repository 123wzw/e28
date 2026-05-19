import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Clock, Zap, Info } from 'lucide-react';
import type { Trace } from '../../shared/types';
import { GanttChart } from '../components/GanttChart';

export function TraceDetail() {
  const { traceId } = useParams<{ traceId: string }>();
  const [trace, setTrace] = useState<Trace | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!traceId) return;
    
    fetch(`/api/traces/${traceId}`)
      .then(res => res.json())
      .then(data => {
        setTrace(data.data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch trace:', err);
        setLoading(false);
      });
  }, [traceId]);

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms.toFixed(2)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="animate-pulse text-slate-400">Loading trace data...</div>
      </div>
    );
  }

  if (!trace) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <Info size={48} className="text-slate-500 mx-auto mb-4" />
          <div className="text-slate-400 mb-4">Trace not found</div>
          <Link to="/" className="text-blue-400 hover:text-blue-300 transition-colors">
            ← Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <Link 
            to="/" 
            className="inline-flex items-center text-slate-400 hover:text-white transition-colors mb-4"
          >
            <ArrowLeft size={16} className="mr-2" />
            Back to Dashboard
          </Link>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Trace Details</h1>
              <p className="text-slate-400 text-sm mt-1 font-mono">{trace.id}</p>
            </div>
            {trace.hasColdStart && (
              <div className="flex items-center px-3 py-1.5 bg-orange-500/20 border border-orange-500/30 rounded-lg">
                <Zap size={16} className="text-orange-400 mr-2" />
                <span className="text-orange-400 text-sm font-medium">Cold Start Detected</span>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4">
            <div className="text-slate-400 text-sm mb-1">Service</div>
            <div className="font-semibold">{trace.rootService}</div>
          </div>
          <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center text-slate-400 text-sm mb-1">
              <Clock size={14} className="mr-1.5" />
              Duration
            </div>
            <div className="font-semibold">{formatDuration(trace.duration)}</div>
          </div>
          <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4">
            <div className="text-slate-400 text-sm mb-1">Spans</div>
            <div className="font-semibold">{trace.spans.length}</div>
          </div>
          {trace.hasColdStart && (
            <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-4">
              <div className="flex items-center text-orange-400 text-sm mb-1">
                <Zap size={14} className="mr-1.5" />
                Cold Start Duration
              </div>
              <div className="font-semibold text-orange-400">
                {formatDuration(trace.totalColdStartDuration)}
              </div>
            </div>
          )}
        </div>

        <div className="mb-8">
          <h2 className="text-lg font-semibold mb-4">Timeline</h2>
          <GanttChart trace={trace} height={500} />
        </div>

        <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-5">
          <h2 className="text-lg font-semibold mb-4">Span Details</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-400">Span Name</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-400">Service</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-slate-400">Duration</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-slate-400">Type</th>
                </tr>
              </thead>
              <tbody>
                {trace.spans.map((span, idx) => (
                  <tr 
                    key={span.id} 
                    className={`border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors ${
                      span.isColdStart ? 'bg-orange-500/5' : ''
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="font-medium">{span.name}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-400 text-sm">
                      {span.serviceName}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-sm">
                      {formatDuration(span.duration)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {span.isColdStart ? (
                        <span className="px-2 py-0.5 bg-orange-500/20 text-orange-400 text-xs rounded-full font-medium">
                          Cold Start
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 bg-slate-700 text-slate-300 text-xs rounded-full">
                          Normal
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-4">
          <div className="flex items-center">
            <div className="w-4 h-4 rounded bg-orange-500 mr-2" />
            <span className="text-sm text-slate-400">Cold Start Span</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-4 rounded bg-blue-500 mr-2" />
            <span className="text-sm text-slate-400">Normal Span</span>
          </div>
        </div>
      </div>
    </div>
  );
}
