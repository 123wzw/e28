import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Server, Zap, Clock, ArrowUpDown } from 'lucide-react';
import type { FunctionStats } from '../../shared/types';

type SortField = 'name' | 'totalInvocations' | 'coldStartRate' | 'avgDuration';
type SortDirection = 'asc' | 'desc';

export function FunctionList() {
  const [functions, setFunctions] = useState<FunctionStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortField, setSortField] = useState<SortField>('coldStartRate');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  useEffect(() => {
    fetch('/api/functions')
      .then(res => res.json())
      .then(data => {
        setFunctions(data.data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch functions:', err);
        setLoading(false);
      });
  }, []);

  const sortedFunctions = [...functions].sort((a, b) => {
    const aVal = a[sortField];
    const bVal = b[sortField];
    
    if (typeof aVal === 'string' && typeof bVal === 'string') {
      return sortDirection === 'asc' 
        ? aVal.localeCompare(bVal) 
        : bVal.localeCompare(aVal);
    }
    
    return sortDirection === 'asc' 
      ? (aVal as number) - (bVal as number) 
      : (bVal as number) - (aVal as number);
  });

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const formatNumber = (num: number) => {
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
    return num.toFixed(0);
  };

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms.toFixed(1)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  const getColdStartColor = (rate: number) => {
    if (rate >= 0.3) return 'text-red-400 bg-red-500/20';
    if (rate >= 0.15) return 'text-orange-400 bg-orange-500/20';
    return 'text-emerald-400 bg-emerald-500/20';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="animate-pulse text-slate-400">Loading functions...</div>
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
              <h1 className="text-2xl font-bold">Functions</h1>
              <p className="text-slate-400 text-sm mt-1">
                {functions.length} serverless functions monitored
              </p>
            </div>
          </div>
        </div>

        <div className="bg-slate-900/50 border border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-700 bg-slate-800/50">
                <th 
                  className="text-left py-4 px-6 text-sm font-medium text-slate-400 cursor-pointer hover:text-white transition-colors"
                  onClick={() => handleSort('name')}
                >
                  <div className="flex items-center gap-2">
                    <Server size={14} />
                    Function Name
                    <ArrowUpDown size={12} className={`transition-opacity ${sortField === 'name' ? 'opacity-100' : 'opacity-50'}`} />
                  </div>
                </th>
                <th 
                  className="text-right py-4 px-6 text-sm font-medium text-slate-400 cursor-pointer hover:text-white transition-colors"
                  onClick={() => handleSort('totalInvocations')}
                >
                  <div className="flex items-center justify-end gap-2">
                    Invocations
                    <ArrowUpDown size={12} className={`transition-opacity ${sortField === 'totalInvocations' ? 'opacity-100' : 'opacity-50'}`} />
                  </div>
                </th>
                <th 
                  className="text-right py-4 px-6 text-sm font-medium text-slate-400 cursor-pointer hover:text-white transition-colors"
                  onClick={() => handleSort('coldStartRate')}
                >
                  <div className="flex items-center justify-end gap-2">
                    <Zap size={14} />
                    Cold Start Rate
                    <ArrowUpDown size={12} className={`transition-opacity ${sortField === 'coldStartRate' ? 'opacity-100' : 'opacity-50'}`} />
                  </div>
                </th>
                <th 
                  className="text-right py-4 px-6 text-sm font-medium text-slate-400 cursor-pointer hover:text-white transition-colors"
                  onClick={() => handleSort('avgDuration')}
                >
                  <div className="flex items-center justify-end gap-2">
                    <Clock size={14} />
                    Avg Duration
                    <ArrowUpDown size={12} className={`transition-opacity ${sortField === 'avgDuration' ? 'opacity-100' : 'opacity-50'}`} />
                  </div>
                </th>
                <th className="text-right py-4 px-6 text-sm font-medium text-slate-400">
                  Avg Cold Start
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedFunctions.map((func) => (
                <tr 
                  key={func.name} 
                  className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors group"
                >
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-slate-800 rounded-lg">
                        <Server size={16} className="text-blue-400" />
                      </div>
                      <div>
                        <div className="font-medium">{func.name}</div>
                        <div className="text-xs text-slate-500">
                          Last invoked: {new Date(func.lastInvocation).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-right font-mono">
                    {formatNumber(func.totalInvocations)}
                  </td>
                  <td className="py-4 px-6 text-right">
                    <span className={`px-2.5 py-1 rounded-full text-sm font-medium ${getColdStartColor(func.coldStartRate)}`}>
                      {(func.coldStartRate * 100).toFixed(1)}%
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right font-mono">
                    {formatDuration(func.avgDuration)}
                  </td>
                  <td className="py-4 px-6 text-right font-mono text-orange-400">
                    {formatDuration(func.avgColdStartDuration)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Zap size={18} className="text-red-400" />
              <span className="font-medium text-red-400">High Cold Start Rate</span>
            </div>
            <div className="text-2xl font-bold">
              {functions.filter(f => f.coldStartRate >= 0.3).length}
            </div>
            <div className="text-sm text-slate-400">functions with {"<"}30% cold start rate</div>
          </div>
          
          <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Clock size={18} className="text-orange-400" />
              <span className="font-medium text-orange-400">Slow Cold Start</span>
            </div>
            <div className="text-2xl font-bold">
              {functions.filter(f => f.avgColdStartDuration >= 500).length}
            </div>
            <div className="text-sm text-slate-400">functions with {"<"}500ms cold start</div>
          </div>
          
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Server size={18} className="text-emerald-400" />
              <span className="font-medium text-emerald-400">Performing Well</span>
            </div>
            <div className="text-2xl font-bold">
              {functions.filter(f => f.coldStartRate < 0.1).length}
            </div>
            <div className="text-sm text-slate-400">functions with {">"}10% cold start rate</div>
          </div>
        </div>
      </div>
    </div>
  );
}
