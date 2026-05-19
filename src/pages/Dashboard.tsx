import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Activity, Zap, Clock, Server, ArrowRight, Filter, TrendingDown, Database } from 'lucide-react';
import type { DashboardStats, Trace, SamplingStats, SamplingConfig } from '../../shared/types';
import { Link } from 'react-router-dom';

export function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [samplingStats, setSamplingStats] = useState<SamplingStats | null>(null);
  const [samplingConfig, setSamplingConfig] = useState<SamplingConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/stats').then(res => res.json()),
      fetch('/api/v1/sampling/stats').then(res => res.json()),
      fetch('/api/v1/sampling/config').then(res => res.json())
    ])
      .then(([statsData, samplingData, configData]) => {
        setStats(statsData.data);
        setSamplingStats(samplingData.data);
        setSamplingConfig(configData.data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch stats:', err);
        setLoading(false);
      });
  }, []);

  const formatNumber = (num: number) => {
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
    return num.toFixed(0);
  };

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms.toFixed(1)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="animate-pulse text-slate-400">Loading...</div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-slate-400">Failed to load dashboard data</div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Invocations',
      value: formatNumber(stats.totalInvocations),
      icon: Activity,
      color: '#3B82F6',
      gradient: 'from-blue-500/20 to-blue-600/5'
    },
    {
      title: 'Cold Start Rate',
      value: `${(stats.coldStartRate * 100).toFixed(1)}%`,
      icon: Zap,
      color: '#FF7D00',
      gradient: 'from-orange-500/20 to-orange-600/5'
    },
    {
      title: 'Average Duration',
      value: formatDuration(stats.avgDuration),
      icon: Clock,
      color: '#10B981',
      gradient: 'from-emerald-500/20 to-emerald-600/5'
    },
    {
      title: 'Active Functions',
      value: stats.functions,
      icon: Server,
      color: '#8B5CF6',
      gradient: 'from-violet-500/20 to-violet-600/5'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Serverless Monitoring</h1>
          <p className="text-slate-400">Real-time insights into your function performance</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statCards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <div
                key={idx}
                className={`bg-gradient-to-br ${card.gradient} border border-slate-800 rounded-xl p-5 transition-all hover:scale-105 hover:border-slate-700`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div
                    className="p-2.5 rounded-lg"
                    style={{ backgroundColor: `${card.color}20` }}
                  >
                    <Icon size={20} style={{ color: card.color }} />
                  </div>
                </div>
                <div className="text-2xl font-bold mb-1">{card.value}</div>
                <div className="text-sm text-slate-400">{card.title}</div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2 bg-slate-900/50 border border-slate-800 rounded-xl p-5">
            <h2 className="text-lg font-semibold mb-4">Cold Start Trend</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stats.coldStartTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis 
                    dataKey="time" 
                    stroke="#64748B" 
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis 
                    stroke="#64748B" 
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1E293B',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      color: '#fff'
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="count"
                    stroke="#FF7D00"
                    strokeWidth={2}
                    dot={{ fill: '#FF7D00', strokeWidth: 2 }}
                    activeDot={{ r: 6, fill: '#FF7D00' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-5">
            <h2 className="text-lg font-semibold mb-4">Recent Traces</h2>
            <div className="space-y-3">
              {stats.recentTraces.slice(0, 5).map((trace: Trace) => (
                <Link
                  key={trace.id}
                  to={`/trace/${trace.id}`}
                  className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg hover:bg-slate-800 transition-colors group"
                >
                  <div>
                    <div className="font-medium text-sm">{trace.rootService}</div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {formatDuration(trace.duration)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {trace.hasColdStart && (
                      <span className="px-2 py-0.5 bg-orange-500/20 text-orange-400 text-xs rounded-full font-medium">
                        Cold
                      </span>
                    )}
                    <ArrowRight size={16} className="text-slate-500 group-hover:text-slate-300 transition-colors" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-5">
            <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
            <div className="space-y-3">
              <Link
                to="/functions"
                className="flex items-center p-4 bg-slate-800/50 rounded-lg hover:bg-slate-800 transition-colors group"
              >
                <Server size={20} className="text-blue-400 mr-3" />
                <div className="flex-1">
                  <div className="font-medium">View All Functions</div>
                  <div className="text-xs text-slate-400 mt-0.5">Check performance of individual functions</div>
                </div>
                <ArrowRight size={16} className="text-slate-500 group-hover:text-slate-300 transition-colors" />
              </Link>
              <Link
                to="/functions"
                className="flex items-center p-4 bg-slate-800/50 rounded-lg hover:bg-slate-800 transition-colors group"
              >
                <Zap size={20} className="text-orange-400 mr-3" />
                <div className="flex-1">
                  <div className="font-medium">Cold Start Analysis</div>
                  <div className="text-xs text-slate-400 mt-0.5">Analyze cold start patterns and anomalies</div>
                </div>
                <ArrowRight size={16} className="text-slate-500 group-hover:text-slate-300 transition-colors" />
              </Link>
            </div>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-5">
            <h2 className="text-lg font-semibold mb-4">OpenTelemetry Integration</h2>
            <div className="p-4 bg-slate-800/30 rounded-lg">
              <div className="text-sm text-slate-300 mb-3">
                Send OTLP traces to this endpoint:
              </div>
              <code className="block p-3 bg-slate-900 rounded text-xs text-emerald-400 overflow-x-auto">
                POST /api/v1/traces
              </code>
              <div className="mt-4 text-xs text-slate-500">
                Supports OpenTelemetry OTLP/JSON format. Cold start spans are automatically detected and highlighted.
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 bg-slate-900/50 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Filter size={20} className="text-cyan-400" />
              Trace Sampling Statistics
            </h2>
            {samplingConfig && (
              <div className="text-xs text-slate-400">
                Default sample rate: <span className="text-cyan-400 font-medium">{(samplingConfig.defaultSampleRate * 100).toFixed(0)}%</span>
                {samplingConfig.enabled ? '' : ' (Disabled)'}
              </div>
            )}
          </div>

          {samplingStats && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-slate-800/50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Activity size={16} className="text-blue-400" />
                    <span className="text-xs text-slate-400">Total Received</span>
                  </div>
                  <div className="text-2xl font-bold text-white">{formatNumber(samplingStats.totalReceived)}</div>
                </div>
                <div className="bg-slate-800/50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Database size={16} className="text-emerald-400" />
                    <span className="text-xs text-slate-400">Sampled</span>
                  </div>
                  <div className="text-2xl font-bold text-emerald-400">{formatNumber(samplingStats.totalSampled)}</div>
                </div>
                <div className="bg-slate-800/50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingDown size={16} className="text-red-400" />
                    <span className="text-xs text-slate-400">Dropped</span>
                  </div>
                  <div className="text-2xl font-bold text-red-400">{formatNumber(samplingStats.totalDropped)}</div>
                </div>
                <div className="bg-slate-800/50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Zap size={16} className="text-orange-400" />
                    <span className="text-xs text-slate-400">Cold Starts Kept</span>
                  </div>
                  <div className="text-2xl font-bold text-orange-400">{samplingStats.coldStartTraces}</div>
                </div>
              </div>

              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={[
                      { name: 'Received', value: samplingStats.totalReceived, color: '#3B82F6' },
                      { name: 'Sampled', value: samplingStats.totalSampled, color: '#10B981' },
                      { name: 'Dropped', value: samplingStats.totalDropped, color: '#EF4444' },
                    ]}
                    margin={{ top: 10, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="name" stroke="#64748B" fontSize={12} />
                    <YAxis stroke="#64748B" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1E293B',
                        border: '1px solid #334155',
                        borderRadius: '8px',
                        color: '#fff'
                      }}
                    />
                    <Bar dataKey="value" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {samplingStats.totalReceived > 0 && (
                <div className="mt-4 p-4 bg-slate-800/30 rounded-lg">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">Effective Sample Rate</span>
                    <span className="text-emerald-400 font-mono font-medium">
                      {((samplingStats.totalSampled / samplingStats.totalReceived) * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="mt-2 h-2 bg-slate-700 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-emerald-500 to-cyan-500 transition-all duration-500"
                      style={{ width: `${(samplingStats.totalSampled / samplingStats.totalReceived) * 100}%` }}
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
