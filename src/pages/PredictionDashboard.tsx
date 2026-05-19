import React, { useState, useEffect } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  BarChart, Bar, Legend, RadarChart, PolarGrid, PolarAngleAxis, Radar,
  PieChart, Pie, Cell
} from 'recharts';
import { 
  Brain, Zap, TrendingUp, Clock, DollarSign, AlertTriangle, 
  ChevronRight, ThermometerSun, Target, BarChart3
} from 'lucide-react';
import type { 
  ColdStartPrediction, 
  WarmupStrategy, 
  OptimizationComparison 
} from '../../shared/types';
import { Link } from 'react-router-dom';

interface StrategyData {
  prediction: ColdStartPrediction;
  strategy: WarmupStrategy;
  comparison: OptimizationComparison;
}

const RISK_COLORS = {
  high: { bg: 'bg-red-500/20', border: 'border-red-500', text: 'text-red-400', fill: '#EF4444' },
  medium: { bg: 'bg-orange-500/20', border: 'border-orange-500', text: 'text-orange-400', fill: '#F59E0B' },
  low: { bg: 'bg-emerald-500/20', border: 'border-emerald-500', text: 'text-emerald-400', fill: '#10B981' }
};

const PRIORITY_COLORS = {
  critical: { bg: 'bg-red-500/20', text: 'text-red-400', label: 'Critical' },
  high: { bg: 'bg-orange-500/20', text: 'text-orange-400', label: 'High' },
  medium: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', label: 'Medium' },
  low: { bg: 'bg-blue-500/20', text: 'text-blue-400', label: 'Low' }
};

export function PredictionDashboard() {
  const [strategies, setStrategies] = useState<StrategyData[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedFunction, setSelectedFunction] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch('/api/prediction/strategies').then(res => res.json()),
      fetch('/api/prediction/summary').then(res => res.json())
    ])
      .then(([strategiesData, summaryData]) => {
        setStrategies(strategiesData.data);
        setSummary(summaryData.data);
        if (strategiesData.data.length > 0) {
          setSelectedFunction(strategiesData.data[0].prediction.functionName);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch prediction data:', err);
        setLoading(false);
      });
  }, []);

  const selectedStrategy = strategies.find(
    s => s.prediction.functionName === selectedFunction
  );

  const getRiskColor = (riskLevel: string) => RISK_COLORS[riskLevel as keyof typeof RISK_COLORS] || RISK_COLORS.low;
  const getPriorityColor = (priority: string) => PRIORITY_COLORS[priority as keyof typeof PRIORITY_COLORS] || PRIORITY_COLORS.low;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="animate-pulse text-slate-400 flex items-center gap-3">
          <Brain size={24} className="animate-spin" />
          Analyzing cold start patterns...
        </div>
      </div>
    );
  }

  const riskDistribution = [
    { name: 'High Risk', value: summary?.criticalPriority || 0, color: '#EF4444' },
    { name: 'Medium Risk', value: summary?.highPriority || 0, color: '#F59E0B' },
    { name: 'Low Risk', value: summary?.mediumPriority || 0, color: '#10B981' }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Brain size={28} className="text-cyan-400" />
            <h1 className="text-3xl font-bold">Cold Start Intelligence</h1>
          </div>
          <p className="text-slate-400">AI-powered prediction and optimization recommendations</p>
        </div>

        {summary && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border border-slate-800 rounded-xl p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2.5 bg-cyan-500/20 rounded-lg">
                  <Target size={20} className="text-cyan-400" />
                </div>
                <span className="text-slate-400 text-sm">Functions Analyzed</span>
              </div>
              <div className="text-3xl font-bold">{summary.totalFunctions}</div>
            </div>

            <div className="bg-gradient-to-br from-red-500/20 to-orange-600/20 border border-slate-800 rounded-xl p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2.5 bg-red-500/20 rounded-lg">
                  <AlertTriangle size={20} className="text-red-400" />
                </div>
                <span className="text-slate-400 text-sm">Critical Priority</span>
              </div>
              <div className="text-3xl font-bold text-red-400">{summary.criticalPriority}</div>
            </div>

            <div className="bg-gradient-to-br from-emerald-500/20 to-teal-600/20 border border-slate-800 rounded-xl p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2.5 bg-emerald-500/20 rounded-lg">
                  <TrendingUp size={20} className="text-emerald-400" />
                </div>
                <span className="text-slate-400 text-sm">Cold Start Reduction</span>
              </div>
              <div className="text-3xl font-bold text-emerald-400">{summary.averageColdStartReduction}%</div>
            </div>

            <div className="bg-gradient-to-br from-violet-500/20 to-purple-600/20 border border-slate-800 rounded-xl p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2.5 bg-violet-500/20 rounded-lg">
                  <DollarSign size={20} className="text-violet-400" />
                </div>
                <span className="text-slate-400 text-sm">Est. Monthly Cost</span>
              </div>
              <div className="text-3xl font-bold">${summary.estimatedTotalCostPerMonth}</div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-1">
            <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-5 h-full">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <ThermometerSun size={18} className="text-orange-400" />
                Risk Assessment
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={riskDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {riskDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1E293B',
                        border: '1px solid #334155',
                        borderRadius: '8px'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center gap-4 mt-4">
                {riskDistribution.map(item => (
                  <div key={item.name} className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-sm text-slate-400">{item.name} ({item.value})</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-5">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Zap size={18} className="text-yellow-400" />
                Function Priorities
              </h2>
              <div className="space-y-3 max-h-72 overflow-y-auto">
                {strategies.map(({ prediction, strategy }) => {
                  const riskColor = getRiskColor(prediction.riskLevel);
                  const priorityColor = getPriorityColor(strategy.priority);
                  
                  return (
                    <div
                      key={prediction.functionName}
                      className={`p-4 rounded-lg border cursor-pointer transition-all ${
                        selectedFunction === prediction.functionName
                          ? 'border-cyan-500 bg-cyan-500/10'
                          : 'border-slate-700 bg-slate-800/30 hover:bg-slate-800/60'
                      }`}
                      onClick={() => setSelectedFunction(prediction.functionName)}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <span className="font-medium">{prediction.functionName}</span>
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${riskColor.bg} ${riskColor.text}`}>
                            Risk: {prediction.riskLevel.toUpperCase()}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${priorityColor.bg} ${priorityColor.text}`}>
                            {priorityColor.label}
                          </span>
                        </div>
                        <ChevronRight size={16} className="text-slate-500" />
                      </div>
                      <div className="grid grid-cols-3 gap-4 text-sm">
                        <div>
                          <div className="text-slate-500">Risk Score</div>
                          <div className="font-semibold" style={{ color: riskColor.fill }}>
                            {prediction.riskScore.toFixed(1)}%
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">Daily Cold Starts</div>
                          <div className="font-semibold">{prediction.predictedColdStartsNextDay}</div>
                        </div>
                        <div>
                          <div className="text-slate-500">Suggested Concurrency</div>
                          <div className="font-semibold text-cyan-400">{strategy.recommendedProvisionedConcurrency}</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {selectedStrategy && (
          <>
            <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-6 mb-8">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <Target size={22} className="text-cyan-400" />
                    Recommendation: {selectedStrategy.prediction.functionName}
                  </h2>
                  <p className="text-slate-400 text-sm mt-1">
                    AI-generated warmup strategy based on historical invocation patterns
                  </p>
                </div>
                <div className={`px-3 py-1.5 rounded-lg font-medium ${getPriorityColor(selectedStrategy.strategy.priority).bg} ${getPriorityColor(selectedStrategy.strategy.priority).text}`}>
                  Priority: {selectedStrategy.strategy.priority.toUpperCase()}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="bg-slate-800/50 rounded-lg p-4">
                  <div className="text-slate-400 text-sm mb-1">Recommended Provisioned Concurrency</div>
                  <div className="text-2xl font-bold text-cyan-400">{selectedStrategy.strategy.recommendedProvisionedConcurrency}</div>
                  <div className="text-xs text-slate-500 mt-1">instances</div>
                </div>
                <div className="bg-slate-800/50 rounded-lg p-4">
                  <div className="text-slate-400 text-sm mb-1">Estimated Monthly Cost</div>
                  <div className="text-2xl font-bold">${selectedStrategy.strategy.estimatedCostPerMonth}</div>
                  <div className="text-xs text-slate-500 mt-1">USD/month</div>
                </div>
                <div className="bg-slate-800/50 rounded-lg p-4">
                  <div className="text-slate-400 text-sm mb-1">Cold Start Reduction</div>
                  <div className="text-2xl font-bold text-emerald-400">-{(selectedStrategy.strategy.estimatedColdStartReduction * 100).toFixed(0)}%</div>
                  <div className="text-xs text-slate-500 mt-1">expected</div>
                </div>
                <div className="bg-slate-800/50 rounded-lg p-4">
                  <div className="text-slate-400 text-sm mb-1">Latency Improvement</div>
                  <div className="text-2xl font-bold text-emerald-400">-{selectedStrategy.strategy.estimatedAvgLatencyReductionMs}ms</div>
                  <div className="text-xs text-slate-500 mt-1">average</div>
                </div>
              </div>

              {selectedStrategy.strategy.scheduleBasedWarmup.enabled && (
                <div className="bg-gradient-to-r from-orange-500/10 to-yellow-500/10 border border-orange-500/30 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Clock size={18} className="text-orange-400" />
                    <span className="font-medium text-orange-400">Schedule-Based Warmup Recommended</span>
                  </div>
                  <div className="text-sm text-slate-300 mb-2">
                    Based on detected periodic patterns, we recommend pre-warming instances at these times:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedStrategy.strategy.scheduleBasedWarmup.warmupTimes.map((time, idx) => (
                      <span key={idx} className="px-3 py-1 bg-slate-800 rounded-full text-sm font-mono">
                        {time}
                      </span>
                    ))}
                  </div>
                  <div className="text-xs text-slate-500 mt-2">
                    Pre-warm {selectedStrategy.strategy.scheduleBasedWarmup.preWarmMinutes} minutes before peak traffic
                  </div>
                </div>
              )}
            </div>

            <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-6 mb-8">
              <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                <BarChart3 size={20} className="text-cyan-400" />
                Optimization Impact Comparison
              </h2>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div>
                  <h3 className="text-sm font-medium text-slate-400 mb-4">Latency Comparison (ms)</h3>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={[
                          { name: 'Avg Latency', Before: selectedStrategy.comparison.before.avgLatencyMs, After: selectedStrategy.comparison.after.avgLatencyMs },
                          { name: 'P99 Latency', Before: selectedStrategy.comparison.before.p99LatencyMs, After: selectedStrategy.comparison.after.p99LatencyMs }
                        ]}
                        margin={{ top: 10, right: 30, left: 0, bottom: 10 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis dataKey="name" stroke="#64748B" />
                        <YAxis stroke="#64748B" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#1E293B',
                            border: '1px solid #334155',
                            borderRadius: '8px'
                          }}
                        />
                        <Legend />
                        <Bar dataKey="Before" fill="#64748B" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="After" fill="#10B981" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-slate-400 mb-4">Daily Cold Starts</h3>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={[
                          { name: 'Before', value: selectedStrategy.comparison.before.coldStartsPerDay },
                          { name: 'After', value: selectedStrategy.comparison.after.coldStartsPerDay }
                        ]}
                        margin={{ top: 10, right: 30, left: 0, bottom: 10 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis dataKey="name" stroke="#64748B" />
                        <YAxis stroke="#64748B" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#1E293B',
                            border: '1px solid #334155',
                            borderRadius: '8px'
                          }}
                        />
                        <Bar dataKey="value" name="Cold Starts" radius={[4, 4, 0, 0]}>
                          <Cell fill="#64748B" />
                          <Cell fill="#10B981" />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="mt-8 grid grid-cols-3 gap-4">
                <div className="bg-slate-800/50 rounded-lg p-4 text-center">
                  <div className="text-slate-400 text-sm mb-1">Avg Latency Reduction</div>
                  <div className="text-3xl font-bold text-emerald-400">
                    {selectedStrategy.comparison.improvement.avgLatencyReductionPercent}%
                  </div>
                </div>
                <div className="bg-slate-800/50 rounded-lg p-4 text-center">
                  <div className="text-slate-400 text-sm mb-1">P99 Latency Reduction</div>
                  <div className="text-3xl font-bold text-emerald-400">
                    {selectedStrategy.comparison.improvement.p99LatencyReductionPercent}%
                  </div>
                </div>
                <div className="bg-slate-800/50 rounded-lg p-4 text-center">
                  <div className="text-slate-400 text-sm mb-1">Cold Start Elimination</div>
                  <div className="text-3xl font-bold text-emerald-400">
                    {selectedStrategy.comparison.improvement.coldStartReductionPercent}%
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-6">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <TrendingUp size={20} className="text-blue-400" />
                Hourly Invocation & Cold Start Pattern Analysis
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={selectedStrategy.prediction.historicalData.map(h => ({
                      hour: `${h.hour.toString().padStart(2, '0')}:00`,
                      invocations: h.count,
                      coldStartRate: h.coldStartRate * 100
                    }))}
                    margin={{ top: 10, right: 30, left: 10, bottom: 10 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="hour" stroke="#64748B" fontSize={11} />
                    <YAxis yAxisId="left" stroke="#64748B" />
                    <YAxis yAxisId="right" orientation="right" stroke="#EF4444" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1E293B',
                        border: '1px solid #334155',
                        borderRadius: '8px'
                      }}
                    />
                    <Legend />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="invocations"
                      name="Invocations"
                      stroke="#3B82F6"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="coldStartRate"
                      name="Cold Start Rate (%)"
                      stroke="#EF4444"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                {selectedStrategy.prediction.patterns.map((pattern, idx) => (
                  <div key={idx} className="flex items-center gap-2 px-3 py-2 bg-slate-800/50 rounded-lg">
                    <span className="text-slate-400 text-sm capitalize">{pattern.type} pattern</span>
                    <span className="text-xs text-slate-500">confidence: {(pattern.confidence * 100).toFixed(0)}%</span>
                    <span className="text-xs px-2 py-0.5 bg-blue-500/20 text-blue-400 rounded">
                      Peak hours: {pattern.peakHours.map(h => `${h}:00`).join(', ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
