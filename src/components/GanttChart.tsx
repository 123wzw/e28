import React, { useState, useMemo, useCallback } from 'react';
import { ChevronRight, ChevronDown } from 'lucide-react';
import type { Span, Trace } from '../../shared/types';

interface GanttChartProps {
  trace: Trace;
  height?: number;
  rowHeight?: number;
}

interface SpanNode {
  span: Span;
  children: SpanNode[];
  depth: number;
  isCollapsed: boolean;
}

const COLD_START_COLOR = '#FF7D00';
const NORMAL_SPAN_COLORS = [
  '#3B82F6',
  '#10B981',
  '#8B5CF6',
  '#EC4899',
  '#06B6D4',
  '#F59E0B',
  '#EF4444'
];

function buildSpanTree(spans: Span[]): SpanNode[] {
  const spanMap = new Map<string, SpanNode>();
  const rootNodes: SpanNode[] = [];
  
  const spanById = new Map(spans.map(s => [s.id, s]));
  
  for (const span of spans) {
    spanMap.set(span.id, {
      span,
      children: [],
      depth: 0,
      isCollapsed: false
    });
  }
  
  for (const span of spans) {
    const node = spanMap.get(span.id)!;
    
    if (span.parentId && spanMap.has(span.parentId)) {
      const parent = spanMap.get(span.parentId)!;
      parent.children.push(node);
      node.depth = parent.depth + 1;
    } else {
      rootNodes.push(node);
    }
  }
  
  function sortChildren(node: SpanNode) {
    node.children.sort((a, b) => a.span.startTime - b.span.startTime);
    node.children.forEach(sortChildren);
  }
  
  rootNodes.sort((a, b) => a.span.startTime - b.span.startTime);
  rootNodes.forEach(sortChildren);
  
  return rootNodes;
}

function flattenSpanTree(nodes: SpanNode[], collapsedIds: Set<string>): SpanNode[] {
  const result: SpanNode[] = [];
  
  function traverse(node: SpanNode) {
    result.push(node);
    if (!collapsedIds.has(node.span.id)) {
      node.children.forEach(traverse);
    }
  }
  
  nodes.forEach(traverse);
  return result;
}

export function GanttChart({ trace, height = 500, rowHeight = 36 }: GanttChartProps) {
  const [hoveredSpan, setHoveredSpan] = useState<Span | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());

  const spanTree = useMemo(() => buildSpanTree(trace.spans), [trace.spans]);
  const visibleSpans = useMemo(() => flattenSpanTree(spanTree, collapsedIds), [spanTree, collapsedIds]);

  const { timeRange, colorMap } = useMemo(() => {
    const startTime = Math.min(...trace.spans.map(s => s.startTime));
    const endTime = Math.max(...trace.spans.map(s => s.endTime));
    const padding = (endTime - startTime) * 0.05;
    
    const serviceNames = [...new Set(trace.spans.map(s => s.serviceName))];
    const colorMap = new Map<string, string>();
    serviceNames.forEach((name, idx) => {
      colorMap.set(name, NORMAL_SPAN_COLORS[idx % NORMAL_SPAN_COLORS.length]);
    });
    
    return {
      timeRange: {
        min: startTime - padding,
        max: endTime + padding,
        total: endTime - startTime + 2 * padding
      },
      colorMap
    };
  }, [trace]);

  const leftPanelWidth = 250;
  const headerHeight = 44;
  const contentHeight = Math.max(200, visibleSpans.length * rowHeight);

  const getXPosition = useCallback((time: number, containerWidth: number) => {
    return ((time - timeRange.min) / timeRange.total) * containerWidth;
  }, [timeRange]);

  const getBarWidth = useCallback((span: Span, containerWidth: number) => {
    const start = getXPosition(span.startTime, containerWidth);
    const end = getXPosition(span.endTime, containerWidth);
    return Math.max(end - start, 4);
  }, [getXPosition]);

  const formatTime = useCallback((ms: number) => {
    if (ms < 1) return `${(ms * 1000).toFixed(0)}μs`;
    if (ms < 1000) return `${ms.toFixed(2)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  }, []);

  const ticks = useMemo(() => {
    const tickCount = 10;
    const ticks = [];
    for (let i = 0; i <= tickCount; i++) {
      const time = timeRange.min + (timeRange.total * i) / tickCount;
      const relativeTime = time - timeRange.min;
      ticks.push({
        position: (i / tickCount) * 100,
        label: formatTime(relativeTime)
      });
    }
    return ticks;
  }, [timeRange, formatTime]);

  const toggleCollapse = useCallback((spanId: string) => {
    setCollapsedIds(prev => {
      const next = new Set(prev);
      if (next.has(spanId)) {
        next.delete(spanId);
      } else {
        next.add(spanId);
      }
      return next;
    });
  }, []);

  const collapseAll = useCallback(() => {
    const allIds = new Set(trace.spans.map(s => s.id));
    setCollapsedIds(allIds);
  }, [trace.spans]);

  const expandAll = useCallback(() => {
    setCollapsedIds(new Set());
  }, []);

  return (
    <div className="bg-slate-900 rounded-lg overflow-hidden flex flex-col" style={{ height }}>
      <div 
        className="flex border-b border-slate-700 flex-shrink-0"
        style={{ height: headerHeight }}
      >
        <div 
          className="flex items-center justify-between px-4 border-r border-slate-700 text-slate-400 text-sm font-medium bg-slate-800/80"
          style={{ width: leftPanelWidth }}
        >
          <span>Spans</span>
          <div className="flex gap-2">
            <button
              onClick={expandAll}
              className="px-2 py-1 text-xs bg-slate-700 hover:bg-slate-600 rounded transition-colors"
              title="Expand all"
            >
              +
            </button>
            <button
              onClick={collapseAll}
              className="px-2 py-1 text-xs bg-slate-700 hover:bg-slate-600 rounded transition-colors"
              title="Collapse all"
            >
              -
            </button>
          </div>
        </div>
        <div className="flex-1 relative bg-slate-800/30 overflow-hidden">
          {ticks.map((tick, idx) => (
            <div
              key={idx}
              className="absolute top-0 bottom-0 text-slate-500 text-xs flex flex-col items-center"
              style={{ left: `${tick.position}%`, transform: 'translateX(-50%)' }}
            >
              <div className="w-px h-2 bg-slate-600" />
              <span className="mt-1 whitespace-nowrap">{tick.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div 
          className="border-r border-slate-700 bg-slate-800/50 overflow-y-auto flex-shrink-0"
          style={{ width: leftPanelWidth }}
        >
          {visibleSpans.map((node) => {
            const { span, depth, children } = node;
            const hasChildren = children.length > 0;
            const isCollapsed = collapsedIds.has(span.id);
            
            return (
              <div
                key={span.id}
                className={`flex items-center px-2 text-sm border-b border-slate-700/50 hover:bg-slate-700/50 transition-colors ${
                  hoveredSpan?.id === span.id ? 'bg-slate-700/50' : ''
                }`}
                style={{ 
                  height: rowHeight,
                  paddingLeft: 8 + depth * 16
                }}
              >
                {hasChildren ? (
                  <button
                    onClick={() => toggleCollapse(span.id)}
                    className="mr-1 p-0.5 hover:bg-slate-600 rounded text-slate-400 hover:text-slate-200 transition-colors"
                    title={isCollapsed ? 'Expand' : 'Collapse'}
                  >
                    {isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                  </button>
                ) : (
                  <div className="w-[22px]" />
                )}
                <span 
                  className="truncate flex-1 text-slate-300"
                  title={span.name}
                >
                  {span.name}
                </span>
                {span.isColdStart && (
                  <span 
                    className="ml-2 px-1.5 py-0.5 text-xs rounded font-medium flex-shrink-0"
                    style={{ backgroundColor: `${COLD_START_COLOR}20`, color: COLD_START_COLOR }}
                  >
                    ❄️
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex-1 overflow-x-auto overflow-y-hidden relative">
          <div 
            className="relative"
            style={{ 
              minWidth: 600,
              height: contentHeight
            }}
          >
            <div className="absolute inset-0 pointer-events-none">
              {ticks.map((tick, idx) => (
                <div
                  key={idx}
                  className="absolute top-0 bottom-0 w-px bg-slate-700/30"
                  style={{ left: `${tick.position}%` }}
                />
              ))}
            </div>

            {visibleSpans.map((node, rowIndex) => {
              const { span } = node;
              return (
                <div
                  key={span.id}
                  className={`absolute flex items-center border-b border-slate-700/30 ${
                    hoveredSpan?.id === span.id ? 'bg-slate-700/20' : ''
                  }`}
                  style={{
                    top: rowIndex * rowHeight,
                    height: rowHeight,
                    left: 0,
                    right: 0
                  }}
                >
                  <div
                    className="h-5 rounded cursor-pointer transition-all hover:brightness-110 hover:scale-y-110"
                    style={{
                      marginLeft: `calc(${((span.startTime - timeRange.min) / timeRange.total) * 100}% - 0px)`,
                      width: `calc(${((span.endTime - span.startTime) / timeRange.total) * 100}%)`,
                      minWidth: 4,
                      backgroundColor: span.isColdStart ? COLD_START_COLOR : colorMap.get(span.serviceName),
                      boxShadow: span.isColdStart ? `0 0 8px ${COLD_START_COLOR}40` : 'none'
                    }}
                    onMouseEnter={(e) => {
                      setHoveredSpan(span);
                      setTooltipPosition({ x: e.clientX, y: e.clientY });
                    }}
                    onMouseLeave={() => setHoveredSpan(null)}
                    onMouseMove={(e) => setTooltipPosition({ x: e.clientX, y: e.clientY })}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {hoveredSpan && (
        <div
          className="fixed z-50 pointer-events-none bg-slate-800 border border-slate-600 rounded-lg p-3 shadow-xl"
          style={{
            left: Math.min(tooltipPosition.x + 15, window.innerWidth - 250),
            top: Math.min(tooltipPosition.y + 15, window.innerHeight - 200),
            minWidth: 220
          }}
        >
          <div className="text-sm font-medium text-white mb-2 flex items-center gap-2">
            {hoveredSpan.name}
            {hoveredSpan.isColdStart && (
              <span className="text-orange-400">❄️</span>
            )}
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Service:</span>
              <span className="text-slate-200 font-mono">{hoveredSpan.serviceName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Duration:</span>
              <span className="text-slate-200 font-mono">{formatTime(hoveredSpan.duration)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Start Time:</span>
              <span className="text-slate-200 font-mono">{formatTime(hoveredSpan.startTime - timeRange.min)}</span>
            </div>
            {hoveredSpan.coldStartDuration !== undefined && (
              <div className="flex justify-between">
                <span className="text-slate-400">Cold Start:</span>
                <span className="text-orange-400 font-mono font-medium">
                  {formatTime(hoveredSpan.coldStartDuration)}
                </span>
              </div>
            )}
            {Object.keys(hoveredSpan.attributes).length > 0 && (
              <div className="mt-2 pt-2 border-t border-slate-600">
                <div className="text-slate-400 mb-1">Attributes:</div>
                <div className="max-h-24 overflow-y-auto space-y-0.5">
                  {Object.entries(hoveredSpan.attributes).slice(0, 5).map(([key, value]) => (
                    <div key={key} className="flex justify-between gap-2">
                      <span className="text-slate-500 truncate">{key}:</span>
                      <span className="text-slate-300 truncate max-w-[120px]">{String(value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
